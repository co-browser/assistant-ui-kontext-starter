"use client";

import { KontextApp } from "@kontext.dev/kontext-sdk/react";
import { ReactNode } from "react";

interface AppKontextProviderProps {
  userId: string;
  children: ReactNode;
}

export function AppKontextProvider({ userId, children }: AppKontextProviderProps) {
  const apiUrl = process.env.NEXT_PUBLIC_KONTEXT_API_URL;
  return (
    <KontextApp
      userId={userId}
      userTokenEndpoint="/api/kontext/user-token"
      {...(apiUrl ? { apiUrl } : {})}
    >
      {children}
    </KontextApp>
  );
}
