"use client";

import { type ComponentProps, type ReactNode, useId } from "react";
import { cn } from "../lib/cn";

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectProps = ComponentProps<"select"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options?: readonly SelectOption[];
  fieldClassName?: string;
};

export function Select({
  label,
  hint,
  error,
  options,
  children,
  fieldClassName,
  className,
  id: suppliedId,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: SelectProps) {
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
      <select
        {...props}
        id={id}
        className={cn("lk-control", className)}
        aria-invalid={error ? true : invalid}
        aria-describedby={description}
      >
        {options
          ? options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))
          : children}
      </select>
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
