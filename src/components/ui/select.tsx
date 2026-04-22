import * as React from "react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        "h-11 w-full rounded-2xl border border-[var(--line-strong)] bg-[var(--panel-strong)] px-4 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--accent)]",
        className,
      )}
      {...props}
    />
  );
});
