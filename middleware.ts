import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { USER_ID_COOKIE_NAME } from "@/lib/user-id";

export function middleware(request: NextRequest) {
  let userId = request.cookies.get(USER_ID_COOKIE_NAME)?.value;
  const requestHeaders = new Headers(request.headers);

  if (!userId) {
    userId = crypto.randomUUID();
  }

  requestHeaders.set("x-kontext-user-id", userId);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.cookies.set({
    name: USER_ID_COOKIE_NAME,
    value: userId,
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
