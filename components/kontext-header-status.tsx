"use client";

import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { KontextConnectButton } from "@kontext.dev/kontext-sdk/components";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { KontextManageDropdown } from "@/components/kontext-manage-dropdown";
export function KontextHeaderStatus() {
  const {
    connectionStatus,
    isUserReady,
    isGmailConnected,
    isLoading,
    gmailStatus,
  } = useKontext();

  const readyStates: Array<string | undefined> = ["ready", "connected", "linked", "authenticated"];
  const isConnected = readyStates.includes(connectionStatus);
  const statusLoading =
    isLoading || connectionStatus === "initializing" || !isUserReady || gmailStatus === "unknown";

  if (statusLoading) {
    return (
      <div className="flex items-center gap-1.5">
        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground/70" />
        <span className="text-xs font-medium text-muted-foreground">Preparing Kontext…</span>
      </div>
    );
  }

  if (isConnected) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 px-3 py-1.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {isGmailConnected ? (
            <span className="glow-kontext inline-flex items-center px-1 font-medium text-foreground">
              Personalized with Gmail
            </span>
          ) : (
            <span className="inline-flex items-center px-1 font-medium text-foreground">
              Connect Gmail for personalization
            </span>
          )}
        </div>
        {isGmailConnected ? (
          <KontextManageDropdown
            trigger={
              <Button variant="outline" size="sm" className="ml-3 h-7 px-3 text-xs">
                Manage
              </Button>
            }
          />
        ) : (
          <KontextManageDropdown
            trigger={
              <KontextConnectButton
                size="sm"
                connectLabel="Connect Gmail"
                reconnectLabel="Reconnect Gmail"
                className="ml-3 inline-flex h-7 items-center gap-1 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              />
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <KontextConnectButton
        size="sm"
        connectLabel="Connect Gmail"
        reconnectLabel="Reconnect Gmail"
      />
      <span className="text-[10px] text-muted-foreground">Connect Gmail to personalize Profile and Vault</span>
    </div>
  );
}
