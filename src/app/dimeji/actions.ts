"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkAdminPassword, clearAdminCookie, isAdmin, setAdminCookie } from "@/lib/admin";
import { db } from "@/lib/db";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import { adminStatusSchema, formString, FormState } from "@/lib/validation";
import { syncRewards } from "@/lib/rewards-sync";
import { formatDate, todayInBusinessZone } from "@/lib/dates";
import { formatStartTime } from "@/lib/schedule-rules";
import { sendEmail } from "@/lib/email";
import { cleanersFreeFor } from "@/lib/scheduling";
import { BRAND_NAME, CLEANERS_PER_VISIT } from "../../../config/site";

export async function adminLoginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const ip = await getClientIp();
  const limit = consumeRateLimit("adminLogin", ip);
  if (!limit.ok) return { status: "error", message: "Too many attempts. Try again later." };

  if (!checkAdminPassword(formString(formData, "password"))) {
    return { status: "error", message: "Incorrect password." };
  }
  await setAdminCookie();
  redirect("/dimeji");
}

export async function adminLogoutAction(): Promise<void> {
  await clearAdminCookie();
  redirect("/dimeji");
}

/** Owner actions on a booking: confirm, mark complete, cancel, and record payment status. */
export async function updateBookingAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");

  const parsed = adminStatusSchema.safeParse({
    bookingId: formString(formData, "bookingId"),
    status: formString(formData, "status"),
    paymentStatus: formString(formData, "paymentStatus") || undefined,
  });
  if (!parsed.success) return;

  const data: { status: string; paymentStatus?: string } = { status: parsed.data.status };
  if (parsed.data.paymentStatus) data.paymentStatus = parsed.data.paymentStatus;

  const booking = await db.booking.update({
    where: { id: parsed.data.bookingId },
    data,
    include: { cleaners: { include: { cleaner: true } } },
  });
  if (booking.userId) await syncRewards(booking.userId); // completing a visit can earn a reward

  // Confirming a visit tells the client when to expect their cleaners.
  if (parsed.data.status === "confirmed") {
    const names = booking.cleaners.map((c) => c.cleaner.name);
    await sendEmail({
      to: booking.email,
      subject: `Your ${BRAND_NAME} visit is confirmed: ${booking.confirmationCode}`,
      text: [
        `Hi ${booking.name},`,
        "",
        `Your visit on ${formatDate(booking.scheduledFor)} is confirmed.`,
        `Estimated arrival: ${formatStartTime(booking.startTime)}`,
        `Your cleaners: ${names.length > 0 ? names.join(" and ") : "we'll send their names shortly"}`,
        "",
        `Confirmation code: ${booking.confirmationCode}`,
      ].join("\n"),
    });
  }
  revalidatePath("/dimeji", "layout");
  revalidatePath("/dashboard");
}

/** Owner assigns two cleaners to a visit by hand. Both must be active and free at the visit time. */
export async function assignCleanersAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { status: "error", message: "Please log in again." };
  const bookingId = formString(formData, "bookingId");
  const cleanerIds = [...new Set(formData.getAll("cleanerId").map(String).filter(Boolean))];
  if (cleanerIds.length !== CLEANERS_PER_VISIT) {
    return { status: "error", message: `Choose ${CLEANERS_PER_VISIT} different cleaners.` };
  }

  const booking = await db.booking.findUnique({ where: { id: bookingId }, select: { id: true, scheduledFor: true, startTime: true, deepClean: true } });
  if (!booking) return { status: "error", message: "Booking not found." };

  const free = await cleanersFreeFor({
    cleanerIds,
    date: booking.scheduledFor,
    startTime: booking.startTime,
    deepClean: booking.deepClean,
    excludeBookingId: booking.id,
  });
  if (!free) {
    return { status: "error", message: "One of those cleaners is busy at that time, or inactive. Choose others." };
  }

  await db.bookingCleaner.deleteMany({ where: { bookingId: booking.id } });
  await db.bookingCleaner.createMany({ data: cleanerIds.map((cleanerId) => ({ bookingId: booking.id, cleanerId })) });
  revalidatePath("/dimeji", "layout");
  revalidatePath("/dashboard");
  return { status: "success", message: "Cleaners assigned." };
}

/** Owner grants a free deep clean by hand (for example as a goodwill gesture). */
export async function grantRewardAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");
  const userId = formString(formData, "userId");
  const note = formString(formData, "note").trim().slice(0, 200);
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return;
  await db.reward.create({
    data: { userId, source: "manual", earnedOn: todayInBusinessZone(), note: note || "Granted by owner" },
  });
  revalidatePath(`/dimeji/users/${userId}`);
}

/** Owner voids an unused reward (only available rewards can be voided). */
export async function voidRewardAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");
  const rewardId = formString(formData, "rewardId");
  const userId = formString(formData, "userId");
  await db.reward.updateMany({ where: { id: rewardId, status: "available" }, data: { status: "void" } });
  revalidatePath(`/dimeji/users/${userId}`);
}

/** Owner adds a cleaner to the list. Only active cleaners are matched to visits. */
export async function addCleanerAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");
  const name = formString(formData, "name").trim().slice(0, 60);
  if (name.length < 2) return;
  const photoUrl = parsePhotoUrl(formString(formData, "photoUrl"));
  await db.cleaner.create({ data: { name, photoUrl } });
  revalidatePath("/dimeji/cleaners");
}

/** Owner sets or clears a cleaner's photo link. */
export async function updateCleanerPhotoAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");
  const cleanerId = formString(formData, "cleanerId");
  await db.cleaner.update({ where: { id: cleanerId }, data: { photoUrl: parsePhotoUrl(formString(formData, "photoUrl")) } });
  revalidatePath("/dimeji/cleaners");
  revalidatePath("/dashboard");
}

/** Accepts an https link to an image, or nothing (null clears the photo). */
function parsePhotoUrl(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
}

/** Owner turns a cleaner on or off. Visits already assigned keep their cleaners. */
export async function toggleCleanerAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/dimeji");
  const cleanerId = formString(formData, "cleanerId");
  const cleaner = await db.cleaner.findUnique({ where: { id: cleanerId }, select: { active: true } });
  if (!cleaner) return;
  await db.cleaner.update({ where: { id: cleanerId }, data: { active: !cleaner.active } });
  revalidatePath("/dimeji/cleaners");
}
