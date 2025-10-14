import { openai } from "@ai-sdk/openai";
import { streamText, UIMessage, convertToModelMessages, CoreMessage } from "ai";
import { createKontext } from "@/lib/server-kontext";
import { cookies } from "next/headers";
import { COOKIE_CHAT_MODE, COOKIE_SELECTED_FILE, COOKIE_USE_USER_QUERY } from "@/lib/cookies";
import type { VaultQueryResponse, VaultQueryHit } from "@kontext.dev/kontext-sdk";

// Simple in-memory cache of the last successful system prompt per user.
// Helps survive transient CONTEXT_FAILED errors from the Kontext API without forcing reconnects.
const SYSTEM_PROMPT_CACHE = new Map<string, { prompt: string; at: number }>();

export async function POST(req: Request) {
  const body = await req.json();
  const messages: UIMessage[] = body.messages;
  // Convert messages up-front to reliably extract userQuery text
  const modelMessages: CoreMessage[] = convertToModelMessages(messages);

  // Get userId from cookie for Kontext personalization
  const cookieStore = await cookies();
  const userId = cookieStore.get("kontext_user_id")?.value;
  const useUserQueryCookie = cookieStore.get(COOKIE_USE_USER_QUERY)?.value;
  const chatModeCookie = cookieStore.get(COOKIE_CHAT_MODE)?.value;
  const selectedVaultFileCookie = cookieStore.get(COOKIE_SELECTED_FILE)?.value;
  const useUserQuery: boolean = useUserQueryCookie
    ? useUserQueryCookie === "1"
    : body.useUserQuery !== false; // default true unless explicitly disabled
  const isVaultMode = chatModeCookie === "vault";

  // Context personalization is enabled only when a Kontext userId cookie is present

  let systemPrompt: string | undefined;
  let hasTurnContext = false;
  const extractUserQuery = (): string | undefined => {
    try {
      const lastUser = [...modelMessages].reverse().find((m) => m.role === "user");
      const c = lastUser?.content as unknown;
      if (typeof c === "string") return c;
      if (Array.isArray(c)) {
        type TextPart = { type?: string; text?: string; content?: string } | string;
        const isTextPart = (obj: unknown): obj is { type: string; text: string } => {
          if (typeof obj !== "object" || obj === null) return false;
          const rec = obj as Record<string, unknown>;
          return rec.type === "text" && typeof rec.text === "string";
        };
        const hasContent = (obj: unknown): obj is { content: string } => {
          if (typeof obj !== "object" || obj === null) return false;
          const rec = obj as Record<string, unknown>;
          return typeof rec.content === "string";
        };
        const joined = c
          .map((part: TextPart) => {
            if (typeof part === "string") return part;
            if (isTextPart(part)) return part.text;
            if (hasContent(part)) return part.content;
            return "";
          })
          .join(" ")
          .trim();
        return joined || undefined;
      }
    } catch {}
    return undefined;
  };
  const userQuery = extractUserQuery();

  let cacheHit = false;
  let fallbackMode: 'none' | 'cached' | 'retry-no-userQuery' | 'consent-required' | 'vault' = 'none';

  // Fetch personalized context if user is connected
  if (userId) {
    if (isVaultMode) {
      try {
        const kontext = createKontext(userId);
        const vaultResult = await kontext.vault.query({
          userId,
          query: userQuery ?? "",
          fileId: selectedVaultFileCookie || undefined,
          includeAnswer: true,
        });

        systemPrompt = formatVaultPrompt({
          query: userQuery ?? "",
          fileId: selectedVaultFileCookie || undefined,
          result: vaultResult,
        });
        hasTurnContext = true;
        fallbackMode = "vault";
      } catch (error) {
        const message = error instanceof Error ? error.message : "Kontext vault query failed";
        systemPrompt = `Vault query failed with error: ${message}. Inform the user that vault results are unavailable.`;
      }
    } else {
      try {
        const kontext = createKontext(userId);

        // Add retry logic for better reliability
        let attempts = 0;
        const maxAttempts = 2;
        let context;

        while (attempts < maxAttempts) {
          try {
            context = await kontext.profile.getProfile({
              userId,
              task: "chat",
              userQuery: useUserQuery ? userQuery : undefined,
              maxTokens: 600,
              privacyLevel: "none",
            });

            if (context?.systemPrompt) {
              break; // Success, exit retry loop
            }
          } catch (err) {
            attempts++;

            // Skip further retries if user hasn’t granted Gmail consent yet
            if (err instanceof Error && /UNAUTHORIZED_USER/i.test(err.message)) {
              throw err;
            }

            if (attempts < maxAttempts) {
              await new Promise((resolve) => setTimeout(resolve, 500));
            } else {
              try {
                context = await kontext.profile.getProfile({
                  userId,
                  task: "chat",
                  maxTokens: 600,
                  privacyLevel: "none",
                });
                fallbackMode = 'retry-no-userQuery';
              } catch {
                throw new Error('Kontext context fetch failed');
              }
            }
          }
        }

        // Augment system prompt with clear behavioral instructions to avoid generic greetings
        const basePrompt = context?.systemPrompt || "";
        const instruction = `You are a personalized assistant. Always answer the user's last message directly and concisely. Use any turn-specific context provided by the server and persona facts to include specific names, projects, numbers, or dates when relevant. Avoid generic greetings; respond with the requested information first.`;
        systemPrompt = `${instruction}\n\n${basePrompt}`.trim();
        // Detect an actual injected turn context section (avoid false positives from our instruction wording)
        hasTurnContext =
          !!systemPrompt && /(^|\n)Context for this turn:/i.test(systemPrompt);

        // Cache the successful system prompt for brief reuse (e.g., 10 minutes)
        if (systemPrompt) {
          SYSTEM_PROMPT_CACHE.set(userId, { prompt: systemPrompt, at: Date.now() });
        }
      } catch (err) {
        if (err instanceof Error && /UNAUTHORIZED_USER/i.test(err.message)) {
          fallbackMode = "consent-required";
        } else {
          const cached = SYSTEM_PROMPT_CACHE.get(userId);
          const tenMinutes = 10 * 60 * 1000;
          if (cached && Date.now() - cached.at <= tenMinutes) {
            systemPrompt = cached.prompt;
            cacheHit = true;
            fallbackMode = fallbackMode === 'none' ? 'cached' : fallbackMode;
          }
        }
      }
    }
  }

  if (systemPrompt) {
    modelMessages.unshift({
      role: "system",
      content: systemPrompt,
    });
  }

  const result = streamText({
    model: openai("gpt-4o"),
    messages: modelMessages,
  });

  // Attach debug headers so you can verify behavior from the client/devtools
  return result.toUIMessageStreamResponse({
    headers: {
      "X-Kontext-UserQuery": useUserQuery ? "1" : "0",
      "X-Kontext-TurnContext": hasTurnContext ? "1" : "0",
      "X-Kontext-Cache": cacheHit ? 'hit' : 'miss',
      "X-Kontext-Fallback": fallbackMode,
      "X-Kontext-Mode": isVaultMode ? "vault" : "profile",
    },
  });
}

function formatVaultPrompt({
  query,
  fileId,
  result,
}: {
  query: string;
  fileId?: string;
  result: VaultQueryResponse;
}) {
  const hits = Array.isArray(result?.hits) ? result.hits : [];
  const answerText = result?.answer?.text ? String(result.answer.text).trim() : "";
  const summary = hits
    .slice(0, 5)
    .map((hit: VaultQueryHit, index: number) => {
      const score = typeof hit?.score === "number" ? ` (score ${hit.score.toFixed(2)})` : "";
      const attributes = (hit?.attributes ?? {}) as Record<string, unknown>;
      const snippet =
        typeof attributes.snippet === "string"
          ? attributes.snippet
          : typeof attributes.text === "string"
          ? attributes.text
          : JSON.stringify(attributes);
      return `${index + 1}. ${hit?.id ?? "unknown id"}${score}\n${snippet}`;
    })
    .join("\n\n");

  const header = fileId
    ? `Vault query for file ${fileId}`
    : "Vault query spanning all files";

  const formattedAnswer = answerText ? `\n\nKontext suggested answer:\n${answerText}` : "";

  return `You are Kontext's vault assistant. Answer directly from the vault results provided.\nQuery: "${query}"\n${header}.\n\nVault hits:\n${summary || "No matches returned."}${formattedAnswer}`;
}
