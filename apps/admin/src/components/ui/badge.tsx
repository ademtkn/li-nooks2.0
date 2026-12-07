import { cn } from "@/lib/cn";
import type { HTMLAttributes } from "react";

const tones = {
  neutral: "bg-slate-100 text-slate-700",
  good: "bg-brand-success/25 text-brand-dark",
  warn: "bg-brand-sun/30 text-brand-dark",
  bad: "bg-brand-danger/25 text-brand-dark",
  info: "bg-brand-accent/20 text-brand-dark",
} as const;

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
