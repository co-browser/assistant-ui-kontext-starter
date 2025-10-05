"use client";

import { useState, useEffect, useRef } from "react";
import { useKontext } from "@kontext.dev/kontext-sdk/react";
import { Loader2, Search } from "lucide-react";
import { useKontextVault } from "@/components/kontext-vault-provider";
type VaultSearchHit = {
  id: string;
  score: number | null;
  attributes: Record<string, unknown>;
};

type VaultSearchResult = {
  hits: VaultSearchHit[];
  answer?: {
    text: string | null;
  };
};

export function KontextVectorSearch() {
  const { isUserReady } = useKontext();
  const { selectedFileId } = useKontextVault();
  const vaultEnabled = isUserReady;
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<VaultSearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErr(null);
    setRes(null);
    if (!q.trim()) return;
    if (!vaultEnabled) {
      setErr("Kontext is still getting ready");
      setOpen(true);
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/kontext/vault/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, topK: 5, fileId: selectedFileId ?? undefined }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error || "Search failed");
      setRes(data as VaultSearchResult);
      setOpen(true);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Search failed");
      setOpen(true);
    } finally {
      setBusy(false);
    }
  };

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">Vector search</span>
        <span className="rounded-full border border-muted-foreground/30 px-2 py-0.5 text-[10px]">
          {selectedFileId ? `File ${selectedFileId.slice(0, 8)} only` : "All files"}
        </span>
      </div>
      <form onSubmit={submit} className="relative">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search..."
          className="h-7 w-full rounded-md bg-muted/30 px-2.5 pr-7 text-[11px] leading-7 placeholder:text-[11px] placeholder:text-muted-foreground/50 outline-none transition-colors hover:bg-muted/40 focus:bg-muted/50 focus:ring-1 focus:ring-ring/20"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && q.trim() && !busy && vaultEnabled) {
              submit();
            }
          }}
        />
        {/* Search/Loading button - only show when focused and has text */}
        {focused && q.trim() && (
          <button
            type="submit"
            disabled={busy || !vaultEnabled}
            className="absolute right-1 top-1/2 -translate-y-1/2 p-1 hover:bg-muted/50 rounded transition-colors disabled:opacity-50"
            aria-label={busy ? "Searching..." : "Search"}
            onMouseDown={(e) => e.preventDefault()} // Prevent blur when clicking button
          >
            {busy ? (
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            ) : (
              <Search className="h-3 w-3 text-muted-foreground" />
            )}
          </button>
        )}
      </form>
      
      {/* Results or Loading state */}
      {open && (busy || res || err) && (
        <div className="absolute top-full mt-2 left-0 right-0 z-50 max-h-96 overflow-auto rounded-md border bg-background shadow-lg p-3">
          {busy && !res && !err && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="ml-2 text-xs text-muted-foreground">Searching...</span>
            </div>
          )}
          {err && !busy && (
            <div className="text-sm text-destructive">{err}</div>
          )}
          {res && !busy && (
            <div className="space-y-3">
              {res.hits.length === 0 ? (
                <div className="text-sm text-muted-foreground">No matches found</div>
              ) : (
                <div className="space-y-2">
                  {res.hits.map((hit, i) => (
                    <div key={`${hit.id}-${i}`} className="rounded-md border p-2">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                        <span>ID: {hit.id.slice(0, 8)}...</span>
                        {typeof hit.score === "number" && (
                          <span>Score: {hit.score.toFixed(3)}</span>
                        )}
                      </div>
                      <div className="text-sm">
                        {renderVaultSnippet(hit.attributes)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {res.answer?.text && (
                <div className="rounded-md border p-2 text-xs text-muted-foreground">
                  <div className="font-medium text-xs mb-1">Answer</div>
                  {res.answer.text}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function renderVaultSnippet(attributes: Record<string, unknown>) {
  const text = extractAttribute(attributes, ["snippet", "text", "content"]);
  if (text) return String(text);
  const subject = extractAttribute(attributes, ["subject", "title"]);
  if (subject) return String(subject);
  return "No content available";
}

function extractAttribute(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return null;
}
