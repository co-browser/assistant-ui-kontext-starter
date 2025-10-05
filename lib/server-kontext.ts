import { Kontext } from "@kontext.dev/kontext-sdk";

export function createKontext(userId: string) {
  const apiKey = process.env.KONTEXT_API_KEY;
  if (!apiKey) {
    throw new Error("KONTEXT_API_KEY is required for server-side Kontext usage");
  }
  const apiUrl = process.env.KONTEXT_API_URL;
  return apiUrl ? new Kontext({ apiKey, apiUrl, userId }) : new Kontext({ apiKey, userId });
}
