import { cookies } from "next/headers";
import { createKontext } from "@/lib/server-kontext";

export const runtime = "nodejs";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("kontext_user_id")?.value;

    if (!userId) {
      return Response.json({ error: "Missing Kontext user" }, { status: 401 });
    }

    const kontext = createKontext(userId);
    const files = await kontext.vault.listFiles({ userId });

    return Response.json(files);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to list files";
    return Response.json({ error: message }, { status: 500 });
  }
}
