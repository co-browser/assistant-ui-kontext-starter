"use client";

import Image from "next/image";
import { useState } from "react";
import { KontextVaultUploader } from "./kontext-vault-uploader";
import { KontextVaultFileList } from "./kontext-vault-file-list";
import { useKontextVault } from "@/components/kontext-vault-provider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw, Info } from "lucide-react";

export function SidebarKontextSection() {
  const { setSelectedFileId } = useKontextVault();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUploaded = (fileId: string) => {
    setSelectedFileId(fileId);
    setRefreshKey((key) => key + 1);
  };

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="px-3 pt-3">
        <div className="group flex items-center gap-2 rounded-lg border border-transparent px-2 py-1 text-sm font-medium text-foreground">
          <div className="relative inline-flex items-center justify-center">
            <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-purple-600/20 to-pink-600/20 blur opacity-0 transition duration-300 group-hover:opacity-100" />
            <div className="relative rounded-lg bg-background p-1.5 shadow-sm ring-1 ring-border/50 transition-all duration-200 group-hover:shadow-md">
              <Image
                src="/kontext-icon.svg"
                alt="Kontext"
                width={16}
                height={16}
                className="opacity-80 transition-opacity group-hover:opacity-100 dark:invert"
              />
            </div>
          </div>
          <span className="text-sm font-medium text-muted-foreground">Kontext</span>
        </div>
      </div>

      <div className="space-y-5 px-3 pb-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-medium text-foreground">Vault</h3>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-transparent bg-transparent text-muted-foreground transition-colors hover:border-muted-foreground/25 hover:bg-muted/30"
                    aria-label="What is the vault?"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={6}>
                  Your files power answers. You decide what’s included.
                </TooltipContent>
              </Tooltip>
            </div>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              aria-label="Refresh vault"
              className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-transparent bg-transparent text-muted-foreground transition-colors hover:border-muted-foreground/25 hover:bg-muted/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <KontextVaultUploader onUploaded={handleUploaded} />
        </div>

        <div className="px-0 text-[11px] text-muted-foreground">Select which files to use in chat</div>
        <KontextVaultFileList refreshKey={refreshKey} />
      </div>
    </div>
  );
}
