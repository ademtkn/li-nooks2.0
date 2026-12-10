"use client";

import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../lib/cn";

export type InputProps = ComponentProps<"input"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  fieldClassName?: string;
};

export function Input({
  label,
  hint,
  error,
  fieldClassName,
  className,
  id: suppliedId,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: InputProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const description =
    [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={cn("lk-field", fieldClassName)}>
      <label htmlFor={id} className="lk-label">
        {label}
      </label>
      <input
        {...props}
        id={id}
        className={cn("lk-control", className)}
        aria-invalid={error ? true : invalid}
        aria-describedby={description}
      />
      {hint && (
        <p id={`${id}-hint`} className="lk-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="lk-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
