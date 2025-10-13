"use client";

import { KontextProvider } from '@kontext.dev/kontext-sdk/react';
import { ReactNode } from 'react';

export function AppKontextProvider({ children }: { children: ReactNode }) {
  return (
    <KontextProvider
      apiUrl={process.env.NEXT_PUBLIC_KONTEXT_API_URL!}
      apiKey={process.env.NEXT_PUBLIC_KONTEXT_API_KEY!}
    >
      {children}
    </KontextProvider>
  );
}
