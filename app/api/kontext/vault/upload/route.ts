import { cookies } from "next/headers";
import { createKontext } from "@/lib/server-kontext";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("kontext_user_id")?.value;
    if (!userId) {
      return Response.json({ error: "Missing Kontext user" }, { status: 401 });
    }

    const contentLength = req.headers.get("content-length");
    if (contentLength && Number(contentLength) > MAX_BYTES * 1.2) {
      return Response.json({ error: "File too large" }, { status: 413 });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Missing file" }, { status: 400 });
    }

    // Validate type: allow text/* and application/json (matching API capabilities)
    const type = file.type || "";
    const isText = type.startsWith("text/");
    const isJson = type === "application/json";
    if (!isText && !isJson) {
      return Response.json({ error: "Only text files (.txt, .csv, .md, etc.) or .json supported" }, { status: 400 });
    }

    const size = file.size ?? 0;
    if (size > MAX_BYTES) {
      return Response.json({ error: "File too large" }, { status: 413 });
    }

    const kontext = createKontext(userId);
    const result = await kontext.vault.upload({ userId, file });

    return Response.json(result);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Upload failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
