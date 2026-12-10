"use client";

import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../lib/cn";

export type ProgressProps = Omit<ComponentProps<"progress">, "value" | "max"> & {
  label: ReactNode;
  value: number;
  max?: number;
  color?: "accent" | "highlight";
  showValue?: boolean;
};

export function Progress({
  label,
  value,
  max = 100,
  color = "accent",
  showValue = true,
  id: suppliedId,
  className,
  ...props
}: ProgressProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const limit = Number.isFinite(max) && max > 0 ? max : 100;
  const current = Number.isFinite(value) ? Math.min(limit, Math.max(0, value)) : 0;
  const percent = `${Math.round((current / limit) * 100)}%`;
  return (
    <div className={cn("lk-progress", className)}>
      <div className="lk-progress-header">
        <label htmlFor={id}>{label}</label>
        {showValue && (
          <span className="lk-progress-value" aria-hidden="true">
            {percent}
          </span>
        )}
      </div>
      <progress
        {...props}
        id={id}
        max={limit}
        value={current}
        aria-valuetext={props["aria-valuetext"] ?? percent}
        className={cn("lk-progress-track", color === "highlight" && "lk-progress-highlight")}
      />
    </div>
  );
}
