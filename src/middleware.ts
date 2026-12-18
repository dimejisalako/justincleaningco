import { NextRequest, NextResponse } from "next/server";

/**
 * Holiday intro. Until New Year's Day (Central time), the homepage shows the intro splash.
 * "Enter the site" links to /?site=1. That sets a cookie for this browser and redirects to a
 * clean "/", so the real homepage shows and the URL stays tidy. The cookie expires on New Year's Day.
 * From January 1, 2027 the intro is no longer served.
 */
const NEW_YEAR_CENTRAL = new Date("2027-01-01T00:00:00-06:00");
const COOKIE = "jcc_intro_done";

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  if (url.pathname !== "/") return NextResponse.next();
  if (Date.now() >= NEW_YEAR_CENTRAL.getTime()) return NextResponse.next();

  if (url.searchParams.get("site") === "1") {
    const clean = req.nextUrl.clone();
    clean.search = "";
    const res = NextResponse.redirect(clean);
    res.cookies.set(COOKIE, "1", {
      path: "/",
      sameSite: "lax",
      expires: NEW_YEAR_CENTRAL,
    });
    return res;
  }

  if (req.cookies.get(COOKIE)?.value === "1") return NextResponse.next();

  url.pathname = "/intro-2027.html";
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/"] };
