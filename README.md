# Justin Cleaning Co. website

Mobile-first website for a residential cleaning company serving Justin, Northlake, Trophy Club, Southlake and Westlake, Texas.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Prisma · PostgreSQL · Zod · bcryptjs · Vitest

## What's included

- **Home:** hero, how it works, service area, pricing calculator, trust section, footer with WhatsApp and contact email.
- **Book a cleaning:** guest booking (no account), address checked against the service area, price shown before submit, confirmation page and confirmation email.
- **Client accounts:** register, log in, log out, forgot and reset password. Dashboard shows upcoming and past visits with amounts, plan details, pause and resume, reschedule and cancel, and saved addresses.
- **Pause rules (enforced on the server):** up to 56 days (8 weeks) per calendar year, no notice period, no fee, paused visits released, resumes at the same price.
- **Admin:** password-protected `/dimeji` listing today's and upcoming bookings, with each visit's arrival time and cleaners. Confirm, mark complete, cancel, and record payment status. `/dimeji/cleaners` adds and deactivates cleaners.
- **Cleaners and arrival times:** each confirmed booking is matched with two active cleaners who are free at the chosen start time. The customer sees the estimated arrival time and the cleaners' names.
- **WhatsApp:** floating click-to-chat button on every page. The prefilled message names the page. No Business API.
- **Legal:** Privacy Policy and Terms of Service, both marked "REVIEW WITH LEGAL".
- **Quality:** Zod validation, rate limits on login, registration, booking and admin login, bcrypt password hashing, pricing and pause unit tests, and a seed script with 3 sample clients.

## Setup (local)

Requires Node.js 18.18 or newer.

```bash
npm install
cp .env.example .env        # then edit .env (see "Fill these in" below)
npx prisma migrate deploy   # creates the tables in your PostgreSQL database
npm run db:seed             # optional: 3 sample clients for the dashboard demo
npm run dev                 # http://localhost:3000
```

Set `DATABASE_URL` in `.env` to a PostgreSQL database you can reach (for example a local install, or a free Neon database).

**Demo logins (from the seed, local only):** `ama@example.com`, `carlos@example.com` or `priya@example.com`, password `DemoPass123!`. Admin: the value of `ADMIN_PASSWORD` in `.env` at `/dimeji`.

### Email in development

No email provider is connected. With `EMAIL_PROVIDER_API_KEY` empty, every email (booking confirmations, password resets) is printed to the terminal where `npm run dev` runs. Password reset links appear there too.

### Tests

```bash
npm test
```

Covers the pricing function (`src/lib/pricing.test.ts`) and the pause limit and notice logic (`src/lib/pause.test.ts`).

## Where things are configured

| What | File |
| --- | --- |
| Square-footage tiers, base prices, frequency discounts, deep clean multiplier, add-on prices | `config/pricing.ts` |
| Cities, ZIP codes we accept, and the 5-mile radius | `config/service-area.ts` |
| Brand name, business address, pause and cancellation rules, start-time hours, visit lengths, cleaners per visit | `config/site.ts` |
| Phone number, contact email, admin password, email settings | `.env` (see `.env.example`) |

No prices are hard-coded in components.

## Fill these in before launch

1. **`config/service-area.ts`:** the listed ZIPs and their centre points are set. Addresses in a listed ZIP are accepted. Other addresses are accepted if they are within `SERVICE_RADIUS_MILES` (5) of a listed ZIP, checked by geocoding through the US Census Geocoder. Confirm the ZIP list is complete.
2. **`.env` → `NEXT_PUBLIC_WHATSAPP_NUMBER`:** your WhatsApp number in international format, digits only (for example `12145550123`). The button is hidden until this is a real number.
3. **`.env` → `NEXT_PUBLIC_CONTACT_EMAIL`:** the public contact email.
4. **`config/site.ts` → `BUSINESS_ADDRESS`:** the business address for the footer and legal pages.
5. **Email provider:** choose one (Resend, Postmark, SES, SendGrid…), set `EMAIL_PROVIDER_API_KEY` and `EMAIL_FROM`, then wire it into `sendEmail()` in `src/lib/email.ts`.
6. **Add-on prices** in `config/pricing.ts`. They are placeholders.
7. **Legal pages:** replace all text marked "REVIEW WITH LEGAL".
8. **Trust section claim:** the home page says every cleaner is background-checked. Confirm this is true before launch.
9. **Secrets:** set a strong `ADMIN_PASSWORD` and a random `ADMIN_SESSION_SECRET` (`openssl rand -hex 32`).

## Business rules implemented

- **Billing:** per visit only. No subscription and no auto-charge. Payment status (`unpaid`, `invoiced`, `paid`) is recorded for the owner. No payment integration.
- **Price per visit:** base price for the home-size tier. Deep clean is 1.5× the base. The frequency discount (10% every two weeks, 15% weekly) applies to the cleaned price. Add-ons are added at their fixed prices and are not discounted. Selecting deep clean includes every add-on at no extra charge, so the add-ons are ticked and greyed out. Homes over 3,500 sq ft get a custom quote and are not auto-priced.
- **Service area:** a listed ZIP is accepted. Any other address is accepted if it is within 5 miles of a listed ZIP's centre point. That check sends the address to the US Census Bureau's geocoder, so mention it in the privacy policy.
- **Pauses:** at most 56 days per calendar year, counted per year when a pause crosses New Year. Can start on any day from today. Overlapping pauses are rejected. Visits in the window are set to `paused` and are not charged. Resuming early keeps the days already used and returns released visits still ahead to `requested`, so the owner re-confirms them.
- **Start times:** visits start on the hour between 8am and 3pm (Central time). Deep cleans must start by 12pm. Standard visits are assumed to take 2 hours and deep cleans 5 hours, so a visit that starts at 3pm should finish by 5pm.
- **Cleaner matching:** when a booking is submitted, two active cleaners are assigned who have no overlapping visit. If fewer than two are free at that time, the customer is asked to pick another start time or date. Reschedules are re-matched the same way.
- **Cancel or reschedule:** 24 hours' notice before the visit's start time (Central time).
- **Confirmation:** bookings start as `requested`. The owner confirms them in `/dimeji`.
- **Email:** sent through Zoho SMTP (`SMTP_*` variables). Every new booking, cancellation and reschedule goes to `BOOKING_NOTIFY_TO` (bookings@justincleaningco.com) with `BOOKING_NOTIFY_CC` (info@justincleaningco.com) copied. Email failures are logged and never block a booking.

## Deploy (Vercel)

> The database is PostgreSQL (Vercel Postgres, powered by Neon). The build runs `prisma migrate deploy`, so `DATABASE_URL` must be set in Vercel before the first build.
>
> The in-memory rate limiter in `src/lib/rate-limit.ts` is also per-instance on serverless. Replace it with Redis or Upstash for real limits.

Once the database is hosted:

1. Push the repository to GitHub.
2. In Vercel, **Add New → Project**, import the repository. The framework preset is Next.js.
3. Add every variable from `.env.example` under **Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your production URL.
4. Build command: `npm run build`. It runs `prisma generate`, then `prisma migrate deploy` against `DATABASE_URL`, then `next build`.
5. Deploy, then test booking, login, the pause flow and `/dimeji` on the production URL.

## Project layout

```
config/          Editable business config (prices, ZIPs, site rules)
prisma/          Schema, seed script, migration files
public/          Logo
src/app/         Pages and server actions (App Router)
src/components/  UI components and client-side forms
src/lib/         Pricing, pause rules, auth, validation, rate limiting, email and WhatsApp helpers
```
