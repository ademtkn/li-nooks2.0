import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";
export type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone; icon?: ReactNode };

const symbols: Record<Exclude<BadgeTone, "neutral">, string> = {
  success: "✓",
  warning: "!",
  danger: "!",
  info: "i",
};

export function Badge({ tone = "neutral", icon, className, children, ...props }: BadgeProps) {
  const marker = icon ?? (tone === "neutral" ? null : symbols[tone]);
  return (
    <span className={cn("lk-badge", `lk-badge-${tone}`, className)} {...props}>
      {marker && (
        <span className="lk-badge-icon" aria-hidden="true">
          {marker}
        </span>
      )}
      {children}
    </span>
  );
}
