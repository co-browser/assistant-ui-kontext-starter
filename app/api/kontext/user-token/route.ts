import { createUserTokenHandler } from "@kontext.dev/kontext-sdk/server";

const apiKey = process.env.KONTEXT_API_KEY;
if (!apiKey) {
  throw new Error("KONTEXT_API_KEY is required to mint user tokens");
}

const kontextApiUrl = process.env.KONTEXT_API_URL;

export const POST = createUserTokenHandler({
  apiKey,
  ...(kontextApiUrl ? { kontextApiUrl } : {}),
});
