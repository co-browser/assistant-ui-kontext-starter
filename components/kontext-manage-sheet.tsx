"use client";

import { RefreshCw, LogOut, Mail, ShieldCheck } from "lucide-react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function KontextManageSheet({
  trigger,
}: {
  trigger: React.ReactNode;
}) {
  const {
    gmailStatus,
    connectionStatus,
    connectGmail,
    refreshProfile,
    isRefreshingProfile,
  } = useKontext();

  const readyStates: Array<string | undefined> = ["connected", "ready", "linked", "authenticated"];
  const isConnected = readyStates.includes(connectionStatus);

  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Kontext</SheetTitle>
          <SheetDescription>
            Connect Gmail to tailor responses with your recent context. You control your data and can disconnect anytime.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <section className="rounded-lg border bg-muted/20 p-4">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              <h3 className="text-sm font-medium">Status</h3>
            </div>
            <div className="text-xs text-muted-foreground">
              {isConnected ? "Connected to Kontext" : "Not connected"}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <h3 className="text-sm font-medium">Connect Gmail</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Tailor responses using your recent context. You control your data and can disconnect anytime.
            </p>
            <div className="flex items-center gap-2">
              <Button onClick={() => connectGmail()} disabled={isRefreshingProfile}>
                {gmailStatus === "error" ? "Reconnect Gmail" : "Connect Gmail"}
              </Button>
              <Button
                variant="outline"
                onClick={() => refreshProfile()}
                disabled={isRefreshingProfile}
              >
                {isRefreshingProfile ? (
                  <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3 animate-spin" /> Refreshing…</span>
                ) : (
                  <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3" /> Refresh</span>
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await fetch("/api/kontext/disconnect", { method: "POST" });
                  window.location.reload();
                }}
              >
                <span className="inline-flex items-center gap-1"><LogOut className="h-3 w-3" /> Disconnect</span>
              </Button>
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
