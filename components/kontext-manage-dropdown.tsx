"use client";

import { useState } from "react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RefreshCw, LogOut, Loader2, Mail } from "lucide-react";

interface KontextManageDropdownProps {
  trigger: React.ReactNode;
}

export function KontextManageDropdown({ trigger }: KontextManageDropdownProps) {
  const {
    isGmailConnected,
    gmailStatus,
    connectionStatus,
    connectGmail,
    refreshProfile,
    isRefreshingProfile,
  } = useKontext();
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<"connect" | "disconnect" | null>(null);

  const runAction = async (action: "connect" | "disconnect", fn: () => Promise<void>) => {
    setPendingAction(action);
    try {
      await fn();
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isGmailConnected ? (
          <>
            <DropdownMenuItem 
              onClick={() => refreshProfile()} 
              disabled={isRefreshingProfile}
              className="px-2 py-1.5 text-xs flex items-center gap-1.5"
            >
              {isRefreshingProfile ? (
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground/60" />
              ) : (
                <RefreshCw className="h-3 w-3 text-muted-foreground/60" />
              )}
              <span className="leading-tight">Refresh</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-0.5" />
            <DropdownMenuItem 
              onClick={() => runAction("disconnect", async () => {
                await fetch("/api/kontext/disconnect", { method: "POST" });
                router.refresh();
              })} 
              disabled={pendingAction !== null}
              className="px-2 py-1.5 text-xs flex items-center gap-1.5"
            >
              {pendingAction === "disconnect" ? (
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground/60" />
              ) : (
                <LogOut className="h-3 w-3 text-muted-foreground/60" />
              )}
              <span className="leading-tight">Disconnect</span>
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem 
            onClick={() => runAction("connect", connectGmail)} 
            disabled={pendingAction !== null}
            className="px-2 py-1.5 text-xs flex items-center gap-1.5"
          >
            {pendingAction === "connect" ? (
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground/60" />
            ) : (
              <Mail className="h-3 w-3 text-muted-foreground/60" />
            )}
            <span className="leading-tight">
              {gmailStatus === "error" || connectionStatus === "token-error"
                ? "Reconnect Gmail"
                : "Connect Gmail"}
            </span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
