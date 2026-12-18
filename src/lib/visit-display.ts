import { formatStartTime, estimatedFinish } from "@/lib/schedule-rules";

/** Minimal shape of a booking with its assigned cleaners, as loaded by the pages. */
export interface VisitWithCleaners {
  startTime: string;
  deepClean: boolean;
  cleaners: { cleaner: { name: string } }[];
}

/** "Arrives 9:00 AM, finishes about 11:00 AM" */
export function arrivalLine(v: Pick<VisitWithCleaners, "startTime" | "deepClean">): string {
  return `Arrives ${formatStartTime(v.startTime)} · finishes about ${estimatedFinish(v.startTime, v.deepClean)}`;
}

/** "Dana L. and Evette B." or a note while cleaners are not yet matched. */
export function cleanerLine(v: Pick<VisitWithCleaners, "cleaners">): string {
  const names = v.cleaners.map((c) => c.cleaner.name);
  if (names.length === 0) return "Cleaners will be matched when we confirm your visit.";
  return names.join(" and ");
}
