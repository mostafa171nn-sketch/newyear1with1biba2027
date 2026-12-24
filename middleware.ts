import { NextResponse, type NextRequest } from "next/server";
import { isBeforeRelease } from "@/lib/releaseGate";

export function middleware(request: NextRequest) {
  if (!isBeforeRelease()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
