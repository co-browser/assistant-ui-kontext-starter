import { cookies } from "next/headers";
import { createKontext } from "@/lib/server-kontext";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId") ?? undefined;
    if (!fileId) {
      return Response.json({ error: "Provide fileId" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const userId = cookieStore.get("kontext_user_id")?.value;
    if (!userId) {
      return Response.json({ error: "Missing Kontext user" }, { status: 401 });
    }

    const kontext = createKontext(userId);
    const status = await kontext.vault.getFileStatus({ userId, fileId });
    return Response.json(status);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Status fetch failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
