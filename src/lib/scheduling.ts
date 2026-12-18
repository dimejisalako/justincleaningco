import { db } from "@/lib/db";
import { CLEANERS_PER_VISIT } from "../../config/site";
import { BusyVisit, CleanerRef, findFreeCleaners, minutesOf, visitHours } from "@/lib/schedule-rules";

/** Booking statuses that hold a cleaner's time. Cancelled and paused visits do not. */
const HOLDING_STATUSES = ["requested", "confirmed"];

/**
 * Finds the cleaners to assign to a visit on a given date and start time.
 * `excludeBookingId` lets a reschedule ignore its own current slot.
 * Returns null when there are not enough free cleaners.
 */
export async function assignCleaners(input: {
  date: Date;
  startTime: string;
  deepClean: boolean;
  excludeBookingId?: string;
}): Promise<CleanerRef[] | null> {
  const pool: CleanerRef[] = await db.cleaner.findMany({
    where: { active: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  if (pool.length < CLEANERS_PER_VISIT) return null;

  const others = await db.booking.findMany({
    where: {
      scheduledFor: input.date,
      status: { in: HOLDING_STATUSES },
      cleaners: { some: {} },
      ...(input.excludeBookingId ? { id: { not: input.excludeBookingId } } : {}),
    },
    select: { startTime: true, deepClean: true, cleaners: { select: { cleanerId: true } } },
  });

  const busy: BusyVisit[] = others.map((b) => {
    const startMin = minutesOf(b.startTime);
    return {
      startMin,
      endMin: startMin + visitHours(b.deepClean) * 60,
      cleanerIds: b.cleaners.map((c) => c.cleanerId),
    };
  });

  return findFreeCleaners({ pool, busy, startTime: input.startTime, deepClean: input.deepClean });
}
