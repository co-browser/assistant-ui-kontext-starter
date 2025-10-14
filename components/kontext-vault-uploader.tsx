"use client";

import { useState, useRef, useEffect } from "react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface KontextVaultUploaderProps {
  onUploaded?: (fileId: string) => void;
}

export function KontextVaultUploader({ onUploaded }: KontextVaultUploaderProps) {
  const { isUserReady } = useKontext();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<
    | { state: "idle" }
    | { state: "uploading" }
    | { state: "processing"; fileId: string }
    | { state: "completed"; fileId: string }
    | { state: "error"; message: string }
  >({ state: "idle" });

  useEffect(() => {
    return () => {
      setStatus({ state: "idle" });
    };
  }, []);

  const beginUpload = () => {
    fileInputRef.current?.click();
  };

  const pollFileStatus = (fileId: string) => {
    setStatus({ state: "processing", fileId });
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/kontext/vault/status?fileId=${encodeURIComponent(fileId)}`);
        const data = await res.json();
        const current = typeof data?.status === "string" ? data.status : "processing";
        if (current === "completed" || current === "failed" || current === "error") {
          window.clearInterval(interval);
          if (current === "completed") {
            setStatus({ state: "completed", fileId });
            onUploaded?.(fileId);
          } else {
            setStatus({ state: "error", message: data?.error || "Processing failed" });
          }
          setBusy(false);
        }
      } catch (error) {
        window.clearInterval(interval);
        const message = error instanceof Error ? error.message : "Unable to confirm upload";
        setStatus({ state: "error", message });
        setBusy(false);
      }
    }, 1500);
  };

  const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const type = file.type || "";
    const isText = type.startsWith("text/");
    const isJson = type === "application/json";
    if (!isText && !isJson) {
      setStatus({ state: "error", message: "Only text files or JSON are supported" });
      return;
    }

    setBusy(true);
    setStatus({ state: "uploading" });

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/kontext/vault/upload", {
        method: "POST",
        body,
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || "Upload failed");
      }

      const fileId = typeof payload?.fileId === "string" ? payload.fileId : undefined;
      if (!fileId) {
        setStatus({ state: "error", message: "Missing file identifier" });
        setBusy(false);
        return;
      }

      pollFileStatus(fileId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      setStatus({ state: "error", message });
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={beginUpload}
            disabled={!isUserReady || busy}
            className="flex w-full items-center justify-between px-4 py-3 text-xs text-muted-foreground transition-colors hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="font-medium text-foreground">Add file</span>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs text-left">
          Bring in notes, transcripts, or exports (text / JSON up to 10 MB).
        </TooltipContent>
      </Tooltip>

      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.csv,.md,.json,text/*,application/json"
        className="hidden"
        onChange={onFileChange}
      />

      {status.state !== "idle" && (
        <div className="px-4 pb-3 text-xs text-muted-foreground">
          {status.state === "uploading" && <span>Uploading…</span>}
          {status.state === "processing" && (
            <div className="flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Processing {status.fileId.slice(0, 8)}…</span>
            </div>
          )}
          {status.state === "completed" && (
            <Badge variant="secondary" className="text-[10px]">
              Uploaded {status.fileId.slice(0, 8)}
            </Badge>
          )}
          {status.state === "error" && <span className="text-destructive">{status.message}</span>}
        </div>
      )}
    </div>
  );
}
