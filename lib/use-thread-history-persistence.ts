import { useEffect, useState } from "react";
import type { UIMessage } from "ai";

const DEFAULT_STORAGE_KEY = "assistant-ui:thread-history";

export const getThreadStorageKey = () => {
  if (typeof window === "undefined") {
    return DEFAULT_STORAGE_KEY;
  }

  const cookie = window.document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("kontext_user_id="));
  const userId = cookie?.split("=")[1]
    ? decodeURIComponent(cookie.split("=")[1]!)
    : null;

  return userId ? `${DEFAULT_STORAGE_KEY}:${userId}` : DEFAULT_STORAGE_KEY;
};

export const readMessagesFromStorage = (storageKey: string): UIMessage[] => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UIMessage[]) : [];
  } catch (error) {
    console.warn("Failed to read assistant history", error);
    return [];
  }
};

export const writeMessagesToStorage = (storageKey: string, messages: UIMessage[]) => {
  if (typeof window === "undefined") {
    return;
  }

  if (!messages.length) {
    window.localStorage.removeItem(storageKey);
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(messages));
};

export const useInitialMessages = (storageKey: string) => {
  const [state, setState] = useState<{ messages: UIMessage[]; isLoaded: boolean }>(
    () => ({ messages: [], isLoaded: false }),
  );

  useEffect(() => {
    setState({ messages: readMessagesFromStorage(storageKey), isLoaded: true });
  }, [storageKey]);

  return state;
};
