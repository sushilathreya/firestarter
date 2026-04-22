import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-[3px] border-[#6d2a22] bg-[linear-gradient(180deg,#ef7058_0%,#d9422f_100%)] text-[#fff4e8] shadow-[inset_0_0_0_2px_rgba(255,226,205,0.22),3px_3px_0_rgba(109,42,34,0.32)] hover:bg-[linear-gradient(180deg,#ef7a63_0%,#c73a29_100%)]",
  secondary:
    "border-[3px] border-[var(--gba-shadow)] bg-[linear-gradient(180deg,var(--gba-shell)_0%,var(--gba-shell-deep)_100%)] text-[var(--ink)] shadow-[inset_0_0_0_2px_var(--gba-inner),3px_3px_0_rgba(69,72,92,0.24)] hover:bg-[#f2f2e8]",
  ghost: "border-[3px] border-transparent text-[var(--ink-muted)] hover:border-[rgba(69,72,92,0.2)] hover:bg-[rgba(248,248,240,0.66)] hover:text-[var(--ink)]",
  danger: "border-[3px] border-[rgba(109,42,34,0.7)] bg-[linear-gradient(180deg,#f2d4cf_0%,#e4beb7_100%)] text-[var(--danger)] shadow-[inset_0_0_0_2px_rgba(255,244,240,0.4),3px_3px_0_rgba(109,42,34,0.18)] hover:bg-[linear-gradient(180deg,#efc8c1_0%,#dfb1a8_100%)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-sm",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
});
