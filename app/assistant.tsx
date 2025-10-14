"use client";

import { useCallback, useMemo } from "react";
import type { UIMessage } from "ai";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { useChatRuntime } from "@assistant-ui/react-ai-sdk";
import { Thread } from "@/components/assistant-ui/thread";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { KontextHeaderStatus } from "@/components/kontext-header-status";
import { KontextVaultProvider } from "@/components/kontext-vault-provider";
import {
  getThreadStorageKey,
  useInitialMessages,
  writeMessagesToStorage,
} from "@/lib/use-thread-history-persistence";

export const Assistant = () => {
  const storageKey = useMemo(() => getThreadStorageKey(), []);
  const { messages: initialMessages, isLoaded } = useInitialMessages(storageKey);

  const onFinish = useCallback(
    ({ messages }: { messages: UIMessage[] }) => {
      writeMessagesToStorage(storageKey, messages);
    },
    [storageKey],
  );

  const runtimeConfig = useMemo(
    () => ({ messages: initialMessages, onFinish }),
    [initialMessages, onFinish],
  );

  const runtime = useChatRuntime(runtimeConfig);

  return (
    <AssistantRuntimeProvider runtime={runtime} key={isLoaded ? "loaded" : "loading"}>
      <KontextVaultProvider>
        <SidebarProvider>
          <div className="flex h-dvh w-full pr-0.5">
            <AppSidebar />
            <SidebarInset>
              <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
                <SidebarTrigger />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbPage>Personalized Chat</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
                <div className="ml-auto">
                  <KontextHeaderStatus />
                </div>
              </header>
              <div className="flex-1 overflow-hidden">
                <Thread />
              </div>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </KontextVaultProvider>
    </AssistantRuntimeProvider>
  );
};
