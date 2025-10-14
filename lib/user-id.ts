import { cookies, headers } from "next/headers";

export const USER_ID_COOKIE_NAME = "kontext_user_id";

export async function getKontextUserId(): Promise<string | null> {
  const headerList = await headers();
  const headerUserId = headerList.get("x-kontext-user-id");
  if (headerUserId) {
    return headerUserId;
  }
  const store = await cookies();
  return store.get(USER_ID_COOKIE_NAME)?.value ?? null;
}

export async function ensureKontextUserId(): Promise<string> {
  const value = await getKontextUserId();
  if (value) return value;
  return crypto.randomUUID();
}

export async function setUserIdCookie(userId: string) {
  const store = await cookies();
  store.set(USER_ID_COOKIE_NAME, userId, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
