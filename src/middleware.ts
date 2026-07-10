import { NextRequest, NextResponse } from "next/server";
import { getCanonicalAppUrl } from "@/lib/app-url";

export function middleware(request: NextRequest) {
  try {
    const canonicalUrl = getCanonicalAppUrl(request.url);
    if (canonicalUrl) {
      return NextResponse.redirect(canonicalUrl, 308);
    }
    return NextResponse.next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid canonical origin configuration";
    return new NextResponse(message, { status: 500 });
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
