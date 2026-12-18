import { NextRequest, NextResponse } from "next/server";

/**
 * Holiday intro. Until New Year's Day (Central time), the homepage shows the intro splash.
 * The splash's "Enter the site" button goes to /?site=1, which skips the splash.
 * From January 1, 2027 the splash is no longer served and the normal homepage shows.
 */
const NEW_YEAR_CENTRAL = new Date("2027-01-01T00:00:00-06:00").getTime();

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  if (url.pathname !== "/") return NextResponse.next();
  if (url.searchParams.get("site") === "1") return NextResponse.next();
  if (Date.now() >= NEW_YEAR_CENTRAL) return NextResponse.next();

  url.pathname = "/intro-2027.html";
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/"] };
