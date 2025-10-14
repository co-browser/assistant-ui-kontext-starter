"use client";

import { useEffect, useId, useState } from "react";
import { getClientCookie, setClientCookie } from "@/lib/cookies-client";
import { COOKIE_USE_USER_QUERY, MAX_AGE_30_DAYS } from "@/lib/cookies";

type ToggleProps = {
  label?: string;
  labelPosition?: "left" | "right";
  className?: string;
};

export function UserQueryToggle({
  label = "Use message for context",
  className,
}: Omit<ToggleProps, "labelPosition">) {
  const [enabled, setEnabled] = useState<boolean>(true);
  const labelId = useId();

  useEffect(() => {
    const flag = getClientCookie(COOKIE_USE_USER_QUERY);
    if (flag) setEnabled(flag === "1");
  }, []);

  useEffect(() => {
    setClientCookie(COOKIE_USE_USER_QUERY, enabled ? "1" : "0", MAX_AGE_30_DAYS);
  }, [enabled]);

  return (
    <div className={["inline-flex items-center gap-2", className].filter(Boolean).join(" ") }>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-labelledby={labelId}
        onClick={() => setEnabled((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            setEnabled((v) => !v);
          }
        }}
        className={[
          "relative inline-flex h-4 w-7 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
          enabled ? "bg-primary" : "bg-muted-foreground/30",
        ].join(" ")}
      >
        <span
          className={[
            "inline-block h-3 w-3 transform rounded-full bg-background shadow-sm transition-transform",
            enabled ? "translate-x-3.5" : "translate-x-1",
          ].join(" ")}
        />
      </button>
      <span id={labelId} className="text-[11px] text-muted-foreground select-none">{label}</span>
    </div>
  );
}

