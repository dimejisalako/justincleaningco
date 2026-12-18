/**
 * SITE CONFIG — brand and contact details.
 * Phone and email come from environment variables so they can change without code edits.
 */

export const BRAND_NAME = "Justin Cleaning Co.";
export const TAGLINE = "Residential cleaning in Justin, Northlake, Trophy Club, Southlake and Westlake";

/** WhatsApp number in international format, digits only. Set in .env. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

/** Contact email shown in the footer. PLACEHOLDER until set in .env. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "info@justincleaningco.com";

/** Shown in the footer and on the legal pages. */
export const BUSINESS_ADDRESS = "Wildflower Ranch, Justin, Texas";

export const CANCELLATION_NOTICE_HOURS = 24;
export const PAUSE_MAX_DAYS_PER_YEAR = 56; // 8 weeks per calendar year
/**
 * SCHEDULING. Cleaners avoid late-night work and finish by 5pm.
 * Visits start on the hour, Central time.
 */
export const EARLIEST_START_HOUR = 8; // 8:00 AM
export const LATEST_START_HOUR = 15; // 3:00 PM
export const DEEP_CLEAN_LATEST_START_HOUR = 12; // deep cleans must start by 12:00 PM
/** Estimated length of each visit. Used to check whether a cleaner is free. */
export const STANDARD_VISIT_HOURS = 2;
export const DEEP_CLEAN_VISIT_HOURS = 5;
/** Every visit gets this many cleaners. The owner assigns them by hand in the admin area. */
export const CLEANERS_PER_VISIT = 2;
/** Daily capacity. Once a day reaches a limit, that day is no longer offered for that type of clean. */
export const MAX_STANDARD_BOOKINGS_PER_DAY = 3;
export const MAX_DEEP_CLEANS_PER_DAY = 2;
