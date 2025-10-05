"use client";

import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { KontextConnectButton, KontextModal, KontextStatus } from "@kontext.dev/kontext-sdk/components";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
 

export function KontextConnectionStatus() {
  const { connectionStatus, isUserReady, isGmailConnected } = useKontext();
 

  if (connectionStatus === "initializing" || !isUserReady) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm text-muted-foreground">Preparing Kontext…</span>
      </div>
    );
  }

  if (isGmailConnected) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <KontextStatus />
        <span className="text-sm text-muted-foreground">Vault + profile connected</span>
        <div className="ml-auto" />
        <KontextModal trigger={<Button variant="ghost" size="sm">Manage</Button>} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <span className="text-sm text-muted-foreground">Connect Gmail to unlock Kontext</span>
      <div className="ml-auto" />
      <KontextConnectButton size="sm" connectLabel="Connect" reconnectLabel="Reconnect" />
    </div>
  );
}
