"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { setClientCookie } from "@/lib/cookies-client";
import { COOKIE_SELECTED_FILE, MAX_AGE_DAY } from "@/lib/cookies";

type KontextVaultContextValue = {
  selectedFileId: string | null;
  setSelectedFileId: (fileId: string | null) => void;
};

const KontextVaultContext = createContext<KontextVaultContextValue | undefined>(undefined);

export function KontextVaultProvider({ children }: { children: React.ReactNode }) {
  const [selectedFileId, setSelectedFileIdState] = useState<string | null>(null);

  useEffect(() => {
    setClientCookie(COOKIE_SELECTED_FILE, selectedFileId ?? "", MAX_AGE_DAY);
  }, [selectedFileId]);

  const setSelectedFileId = (value: string | null) => {
    setSelectedFileIdState(value);
  };

  return (
    <KontextVaultContext.Provider value={{ selectedFileId, setSelectedFileId }}>
      {children}
    </KontextVaultContext.Provider>
  );
}

export function useKontextVault() {
  const ctx = useContext(KontextVaultContext);
  if (!ctx) {
    throw new Error("useKontextVault must be used within a KontextVaultProvider");
  }
  return ctx;
}
