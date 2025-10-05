"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

type UploadResult = { fileId: string; status: string };
type StatusResult = { status: string; progress?: number | null; error?: string | null };
type VaultHit = { id: string; score: number | null; attributes: Record<string, unknown> };
type VaultQueryResult = { hits: VaultHit[]; answer?: { text: string | null } };

export function KontextVaultPanel({
  trigger,
}: {
  trigger: React.ReactNode;
}) {
  const { isUserReady, isGmailConnected, gmailStatus } = useKontext();
  const vaultEnabled = isUserReady && isGmailConnected;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"upload" | "search">("upload");

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [status, setStatus] = useState<StatusResult | null>(null);
  const pollRef = useRef<number | null>(null);

  // Search state
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState<number>(5);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<VaultQueryResult | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const handleUpload = async () => {
    setUploadError(null);
    setUploadResult(null);
    setStatus(null);
    if (!file) {
      setUploadError("Choose a .txt or .json file");
      return;
    }
    const name = file.name.toLowerCase();
    const type = file.type as string | undefined;
    const isTxt = name.endsWith(".txt") || type === "text/plain";
    const isJson = name.endsWith(".json") || type === "application/json";
    if (!isTxt && !isJson) {
      setUploadError("Only .txt or .json supported");
      return;
    }
    if (!vaultEnabled) {
      setUploadError(
        gmailStatus === "connected"
          ? "Kontext is still initializing"
          : "Connect Gmail to upload"
      );
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/kontext/vault/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");

      const fileId = data?.fileId as string | undefined;
      setUploadResult({ fileId: fileId ?? "", status: data?.status ?? "processing" });

      if (!fileId) {
        setStatus({ status: data?.status ?? "processing" });
        return;
      }

      pollRef.current = window.setInterval(async () => {
        try {
          const u = await fetch(`/api/kontext/vault/status?fileId=${encodeURIComponent(fileId)}`);
          const s = await u.json();
          setStatus({ status: s?.status ?? "processing", progress: s?.progress, error: s?.error });
          if (s?.status === "completed" || s?.status === "error" || s?.status === "failed") {
            if (pollRef.current) window.clearInterval(pollRef.current);
            pollRef.current = null;
          }
        } catch {
          if (pollRef.current) window.clearInterval(pollRef.current);
          pollRef.current = null;
          setStatus({ status: "error" });
        }
      }, 1000);
    } catch (e: unknown) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSearch = async () => {
    setSearchError(null);
    setSearchResult(null);
    if (!query.trim()) {
      setSearchError("Enter a query");
      return;
    }
    if (!vaultEnabled) {
      setSearchError(
        gmailStatus === "connected"
          ? "Kontext is still initializing"
          : "Connect Gmail first"
      );
      return;
    }
    setSearching(true);
    try {
      const res = await fetch("/api/kontext/vault/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query, topK }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Search failed");
      setSearchResult(data as VaultQueryResult);
    } catch (e: unknown) {
      setSearchError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const latestFileId = useMemo(() => uploadResult?.fileId ?? "", [uploadResult]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Kontext Vault</SheetTitle>
          <SheetDescription>
            Upload .txt or .json files to your personal vault and run semantic search across them.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-6">
          {!vaultEnabled && (
            <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
              {gmailStatus === "connected"
                ? "Kontext is finalizing setup — try again shortly."
                : "Connect Gmail to use the Kontext vault."}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button variant={tab === "upload" ? "default" : "ghost"} size="sm" onClick={() => setTab("upload")}>
              Upload
            </Button>
            <Button variant={tab === "search" ? "default" : "ghost"} size="sm" onClick={() => setTab("search")}>
              Search
            </Button>
          </div>

          {tab === "upload" ? (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">Accepted: .txt, .json (max 10MB)</div>
              <Input
                type="file"
                accept=".txt,application/json"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                disabled={!vaultEnabled || uploading}
              />
              <div className="flex items-center gap-2">
                <Button onClick={handleUpload} disabled={!vaultEnabled || uploading || !file}>
                  {uploading ? "Uploading…" : "Upload to Kontext"}
                </Button>
                {uploadError && <span className="text-sm text-destructive">{uploadError}</span>}
              </div>
              {uploadResult && (
                <div className="rounded-md border p-3 text-sm">
                  <div className="font-medium">Upload started</div>
                  <div className="text-muted-foreground mt-1">fileId: <code>{uploadResult.fileId || "—"}</code></div>
                  <Separator className="my-2" />
                  <div>Status: {status?.status || uploadResult.status}</div>
                  {status?.error && <div className="text-destructive">{status.error}</div>}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Query</span>
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="What did I capture about onboarding?" />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Top K</span>
                  <Input type="number" value={topK} min={1} max={20} onChange={(e) => setTopK(Number(e.target.value || 5))} />
                </label>
                <label className="text-sm text-muted-foreground">
                  Latest upload ID: <code>{latestFileId || "None"}</code>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleSearch} disabled={!vaultEnabled || searching || !query.trim()}>
                  {searching ? "Searching…" : "Search"}
                </Button>
                {searchError && <span className="text-sm text-destructive">{searchError}</span>}
              </div>
              {searchResult && (
                <div className="rounded-md border p-3 text-sm">
                  <div className="font-medium">Results</div>
                  <Separator className="my-2" />
                  <div className="space-y-2">
                    {searchResult.hits.length === 0 && (
                      <div className="text-muted-foreground">No matches</div>
                    )}
                    {searchResult.hits.map((hit, i) => (
                      <div key={`${hit.id}-${i}`} className="rounded-md border p-2">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                          <span>ID: {hit.id.slice(0, 8)}…</span>
                          {typeof hit.score === "number" && <span>score: {hit.score.toFixed(3)}</span>}
                        </div>
                        <div className="text-sm">{renderSnippet(hit.attributes)}</div>
                      </div>
                    ))}
                    {searchResult.answer?.text && (
                      <div className="rounded-md border bg-muted/40 p-2 text-xs text-muted-foreground">
                        <div className="font-medium text-xs mb-1">Answer</div>
                        {searchResult.answer.text}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <SheetFooter />
      </SheetContent>
    </Sheet>
  );
}

function renderSnippet(attributes: Record<string, unknown>) {
  const candidates = ["snippet", "text", "content", "summary"];
  for (const key of candidates) {
    const value = attributes[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return "No content available";
}
