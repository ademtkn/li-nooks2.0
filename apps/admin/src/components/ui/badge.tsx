import { cn } from "@/lib/cn";
import type { HTMLAttributes } from "react";

const tones = {
  neutral: "admin-badge-neutral",
  good: "admin-badge-good",
  warn: "admin-badge-warn",
  bad: "admin-badge-bad",
  info: "admin-badge-info",
} as const;

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof tones }) {
  return <span className={cn("admin-badge", tones[tone], className)} {...props} />;
}
