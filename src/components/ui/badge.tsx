import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[8px] border-[2px] border-[rgba(69,72,92,0.7)] bg-[linear-gradient(180deg,rgba(248,248,240,0.98)_0%,rgba(235,233,220,0.94)_100%)] px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)] shadow-[inset_0_0_0_1px_rgba(207,207,197,0.9)]",
        className,
      )}
      {...props}
    />
  );
}
