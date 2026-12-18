import {
  CLEANERS_PER_VISIT,
  DEEP_CLEAN_LATEST_START_HOUR,
  DEEP_CLEAN_VISIT_HOURS,
  EARLIEST_START_HOUR,
  LATEST_START_HOUR,
  STANDARD_VISIT_HOURS,
} from "../../config/site";

/**
 * Pure scheduling rules, with no database access, so they can be unit tested.
 * Start times are "HH:mm" strings in Central time.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** Every start time a customer can choose, e.g. ["08:00", "09:00", ..., "15:00"]. */
export const START_TIMES: string[] = Array.from(
  { length: LATEST_START_HOUR - EARLIEST_START_HOUR + 1 },
  (_, i) => `${pad(EARLIEST_START_HOUR + i)}:00`,
);

export function isStartTime(value: string): boolean {
  return START_TIMES.includes(value);
}

/** Minutes after midnight for an "HH:mm" string. */
export function minutesOf(startTime: string): number {
  const [h, m] = startTime.split(":").map(Number);
  return h * 60 + m;
}

export function visitHours(deepClean: boolean): number {
  return deepClean ? DEEP_CLEAN_VISIT_HOURS : STANDARD_VISIT_HOURS;
}

/** A deep clean must start by the deep-clean cut-off; other visits may start at any allowed time. */
export function startAllowed(startTime: string, deepClean: boolean): boolean {
  if (!isStartTime(startTime)) return false;
  if (!deepClean) return true;
  return minutesOf(startTime) <= DEEP_CLEAN_LATEST_START_HOUR * 60;
}

/** "09:00" -> "9:00 AM" */
export function formatStartTime(startTime: string): string {
  const [h, m] = startTime.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${pad(m)} ${suffix}`;
}

/** The time a visit is expected to finish, for display. */
export function estimatedFinish(startTime: string, deepClean: boolean): string {
  const end = minutesOf(startTime) + visitHours(deepClean) * 60;
  return formatStartTime(`${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)}`);
}

export interface CleanerRef {
  id: string;
  name: string;
}

export interface BusyVisit {
  startMin: number;
  endMin: number;
  cleanerIds: string[];
}

/**
 * Picks the cleaners free for a visit. A cleaner is busy if they are on a visit that overlaps
 * in time. Returns null when fewer than CLEANERS_PER_VISIT cleaners are free.
 */
export function findFreeCleaners(input: {
  pool: CleanerRef[];
  busy: BusyVisit[];
  startTime: string;
  deepClean: boolean;
}): CleanerRef[] | null {
  const start = minutesOf(input.startTime);
  const end = start + visitHours(input.deepClean) * 60;
  const busyIds = new Set(
    input.busy.filter((v) => v.startMin < end && start < v.endMin).flatMap((v) => v.cleanerIds),
  );
  const free = input.pool.filter((c) => !busyIds.has(c.id));
  return free.length >= CLEANERS_PER_VISIT ? free.slice(0, CLEANERS_PER_VISIT) : null;
}
