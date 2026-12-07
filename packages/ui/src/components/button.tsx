import { Slot } from "@radix-ui/react-slot";
import { type VariantProps, cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const buttonVariants = cva("lk-btn", {
  variants: {
    variant: {
      navy: "lk-btn-navy",
      gold: "lk-btn-gold",
      sky: "lk-btn-sky",
      white: "lk-btn-white",
    },
    size: {
      sm: "lk-btn-sm",
      md: "",
      lg: "min-h-14 px-8 text-lg",
    },
  },
  defaultVariants: { variant: "navy", size: "md" },
});

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Stili çocuğa uygular (ör. `<a>` veya Next `Link`). */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return <Slot className={classes} {...props} />;
  }
  return <button className={classes} type={type ?? "button"} {...props} />;
}
