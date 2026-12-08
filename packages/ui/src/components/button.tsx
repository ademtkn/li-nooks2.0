"use client";

import { Slot } from "@radix-ui/react-slot";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, ComponentType } from "react";
import { cn } from "../lib/cn";
import { buttonVariants } from "./button-variants";

export { buttonVariants } from "./button-variants";

// Radix ships an older React declaration tree. Keep that interoperability cast at
// this single slot boundary while the public/native Button API uses current React.
const CompatibleSlot = Slot as unknown as ComponentType<ComponentProps<"button">>;

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Stili çocuğa uygular (ör. `<a>` veya Next `Link`). */
    asChild?: boolean;
    loading?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  type,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <CompatibleSlot
        {...props}
        className={classes}
        aria-busy={loading || props["aria-busy"]}
        aria-disabled={disabled || loading || props["aria-disabled"]}
        tabIndex={disabled || loading ? -1 : props.tabIndex}
        onClickCapture={(event) => {
          if (disabled || loading) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          props.onClickCapture?.(event);
        }}
      />
    );
  }
  return (
    <button
      className={classes}
      type={type ?? "button"}
      disabled={disabled || loading}
      {...props}
      aria-busy={loading || props["aria-busy"]}
    />
  );
}
