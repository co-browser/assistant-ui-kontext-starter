import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createKontext } from "@/lib/server-kontext";
import { USER_ID_COOKIE_NAME, setUserIdCookie } from "@/lib/user-id";

export async function POST() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(USER_ID_COOKIE_NAME)?.value;

  if (userId) {
    try {
      const kontext = createKontext(userId);
      await kontext.users.purge({ userId });
    } catch (error) {
      console.error("Failed to purge Kontext user", error);
    }
  }

  const newUserId = crypto.randomUUID();
  await setUserIdCookie(newUserId);

  return NextResponse.json({ userId: newUserId });
}
