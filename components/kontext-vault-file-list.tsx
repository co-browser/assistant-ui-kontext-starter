"use client";

import { useEffect, useState } from "react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Check, Loader2, AlertTriangle } from "lucide-react";
import { useKontextVault } from "@/components/kontext-vault-provider";

type VaultStatus = 'completed' | 'processing' | 'failed' | 'error';

type VaultListEntry = {
  fileId: string;
  originalName?: string | null;
  uploadedAt: string;
  status: VaultStatus;
};

interface KontextVaultFileListProps {
  refreshKey: number;
}

export function KontextVaultFileList({ refreshKey }: KontextVaultFileListProps) {
  const { isUserReady } = useKontext();
  const { selectedFileId, setSelectedFileId } = useKontextVault();
  const [files, setFiles] = useState<VaultListEntry[]>([]);
  
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isUserReady) return;
    void fetchFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUserReady, refreshKey]);

  const fetchFiles = async () => {
    setError(null);
    try {
      const res = await fetch("/api/kontext/vault/list", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Unable to list files");
      const items = Array.isArray(data?.files) ? (data.files as VaultListEntry[]) : [];
      setFiles(items);
      if (items.length > 0 && !selectedFileId) {
        setSelectedFileId(items[0].fileId);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to list files";
      setError(message);
    } finally {
    }
  };

  const formatName = (file: VaultListEntry) => file.originalName?.trim() || `File ${file.fileId.slice(0, 8)}`;
  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown";
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-3">

      <div className="rounded-lg border border-dashed border-muted-foreground/25 bg-muted/20">
        {error ? (
          <div className="p-4 text-xs text-destructive">{error}</div>
        ) : files.length === 0 ? (
          <div className="p-4 text-xs text-muted-foreground">No files yet. Upload to start building your vault.</div>
        ) : (
          <ul className="max-h-64 space-y-1 overflow-y-auto p-2" role="radiogroup" aria-label="Vault file selection">
            <li>
              <button
                type="button"
                role="radio"
                aria-checked={selectedFileId === null}
                onClick={() => setSelectedFileId(null)}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-xs transition-colors",
                  selectedFileId === null ? "bg-background text-foreground" : "hover:bg-muted"
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      "inline-block size-2.5 rounded-full border",
                      selectedFileId === null ? "bg-foreground border-foreground" : "border-muted-foreground"
                    )}
                  />
                  <span className="font-medium">All files</span>
                </span>
                <Badge variant={selectedFileId === null ? "secondary" : "outline"} className="text-[10px]">
                  {files.length}
                </Badge>
              </button>
            </li>
            {files.map((file) => {
              const selected = selectedFileId === file.fileId;
              return (
                <li key={file.fileId}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedFileId(file.fileId)}
                    className={cn(
                      "flex w-full items-start justify-between rounded-md px-3 py-1.5 text-left text-xs transition-colors",
                      selected ? "bg-background text-foreground shadow-sm" : "hover:bg-muted"
                    )}
                  >
                    <span className="flex items-start gap-2">
                      <span
                        aria-hidden
                        className={cn(
                          "mt-1 inline-block size-2.5 rounded-full border",
                          selected ? "bg-foreground border-foreground" : "border-muted-foreground"
                        )}
                      />
                      <span className="space-y-1">
                        <span className="block font-medium text-foreground">{formatName(file)}</span>
                        <span className="block text-[10px] text-muted-foreground">{formatDate(file.uploadedAt)}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {selected && (
                        <span className="text-[10px] text-muted-foreground">only</span>
                      )}
                      {file.status === "completed" && (
                        <Check className="h-3 w-3 text-muted-foreground" aria-label="processed" />
                      )}
                      {file.status === "processing" && (
                        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" aria-label="processing" />
                      )}
                      {file.status === "failed" && (
                        <AlertTriangle className="h-3 w-3 text-destructive" aria-label="failed" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
