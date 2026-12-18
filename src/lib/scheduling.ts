import { db } from "@/lib/db";
import { toDateOnly } from "@/lib/dates";
import { MAX_DEEP_CLEANS_PER_DAY, MAX_STANDARD_BOOKINGS_PER_DAY } from "../../config/site";
import { BusyVisit, CleanerRef, findFreeCleaners, minutesOf, visitHours } from "@/lib/schedule-rules";

/** Booking statuses that use up a day's capacity and a cleaner's time. Cancelled and paused visits do not. */
const HOLDING_STATUSES = ["requested", "confirmed"];

/**
 * Daily capacity. Visits are booked by hand: the owner assigns cleaners in the admin area,
 * and this module only decides which days are still open and whether chosen cleaners are free.
 */

/** Days (YYYY-MM-DD) in the range that are full for standard cleans and for deep cleans. */
export async function fullDates(from: Date, to: Date): Promise<{ standard: string[]; deep: string[] }> {
  const rows = await db.booking.groupBy({
    by: ["scheduledFor", "deepClean"],
    where: { scheduledFor: { gte: from, lte: to }, status: { in: HOLDING_STATUSES } },
    _count: { _all: true },
  });
  const standard: string[] = [];
  const deep: string[] = [];
  for (const r of rows) {
    const key = toDateOnly(r.scheduledFor);
    if (r.deepClean && r._count._all >= MAX_DEEP_CLEANS_PER_DAY) deep.push(key);
    if (!r.deepClean && r._count._all >= MAX_STANDARD_BOOKINGS_PER_DAY) standard.push(key);
  }
  // Standard and deep cleans have separate limits, so a day can be full for one and open for the other.
  return { standard: [...new Set(standard)], deep: [...new Set(deep)] };
}

/** True when no more visits of this type can be booked on the date. */
export async function isDayFull(date: Date, deepClean: boolean, excludeBookingId?: string): Promise<boolean> {
  const count = await db.booking.count({
    where: {
      scheduledFor: date,
      deepClean,
      status: { in: HOLDING_STATUSES },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
  });
  return count >= (deepClean ? MAX_DEEP_CLEANS_PER_DAY : MAX_STANDARD_BOOKINGS_PER_DAY);
}

/**
 * True when every one of the given cleaners is free for the visit. Used when the owner assigns
 * cleaners by hand. `excludeBookingId` lets a visit ignore its own current assignment.
 */
export async function cleanersFreeFor(input: {
  cleanerIds: string[];
  date: Date;
  startTime: string;
  deepClean: boolean;
  excludeBookingId?: string;
}): Promise<boolean> {
  const cleaners: CleanerRef[] = await db.cleaner.findMany({
    where: { id: { in: input.cleanerIds }, active: true },
    select: { id: true, name: true },
  });
  if (cleaners.length !== input.cleanerIds.length) return false;

  const others = await db.booking.findMany({
    where: {
      scheduledFor: input.date,
      status: { in: HOLDING_STATUSES },
      cleaners: { some: { cleanerId: { in: input.cleanerIds } } },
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

  // The pool is exactly the chosen cleaners, so the check passes only if all of them are free.
  const free = findFreeCleaners({ pool: cleaners, busy, startTime: input.startTime, deepClean: input.deepClean });
  return free !== null && free.length === cleaners.length;
}
