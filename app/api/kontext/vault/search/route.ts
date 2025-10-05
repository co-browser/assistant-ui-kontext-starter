import { cookies } from "next/headers";
import { createKontext } from "@/lib/server-kontext";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("kontext_user_id")?.value;
    if (!userId) {
      return Response.json({ error: "Missing Kontext user" }, { status: 401 });
    }

    const body = await req.json();
    const query: string | undefined = typeof body?.query === "string" ? body.query : undefined;
    const fileId: string | undefined = typeof body?.fileId === "string" ? body.fileId : undefined;
    const topK: number | undefined = typeof body?.topK === "number" ? body.topK : undefined;
    if (!query || !query.trim()) {
      return Response.json({ error: "Missing query" }, { status: 400 });
    }

    const kontext = createKontext(userId);
    const res = await kontext.vault.query({ userId, query, topK, fileId });
    return Response.json(res);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Search failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
