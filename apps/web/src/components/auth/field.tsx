"use client";

import { cn } from "@linooks/ui/components";
import { type ComponentProps, type ReactNode, useId } from "react";

export function Field({
  label,
  error,
  icon,
  trailing,
  plain = false,
  className,
  ...input
}: ComponentProps<"input"> & {
  label: string;
  error?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  plain?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="space-y-2 text-left">
      <label
        htmlFor={id}
        className={cn("block text-sm font-extrabold", plain ? "text-slate-900" : "text-ln-navy")}
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ln-blue">
            {icon}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "min-h-touch w-full text-base text-ln-navy-dark placeholder:text-slate-500",
            plain
              ? "rounded-lg border border-slate-400 bg-white px-3"
              : "rounded-xl border border-[var(--lk-control-border)] bg-white px-4",
            icon && "pl-12",
            trailing && "pr-14",
            className,
          )}
          {...input}
        />
        {trailing && <span className="absolute right-1 top-1/2 -translate-y-1/2">{trailing}</span>}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
