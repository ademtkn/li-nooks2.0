import { cva } from "class-variance-authority";

/** Pure class generation stays callable from server components. */
export const buttonVariants = cva("lk-btn", {
  variants: {
    variant: {
      navy: "lk-btn-navy",
      gold: "lk-btn-gold",
      sky: "lk-btn-sky",
      white: "lk-btn-white",
      primary: "lk-btn-primary",
      secondary: "lk-btn-secondary",
      outline: "lk-btn-outline",
      ghost: "lk-btn-ghost",
      danger: "lk-btn-danger",
    },
    size: {
      sm: "lk-btn-sm",
      md: "",
      lg: "min-h-14 px-8 text-lg",
      icon: "lk-btn-icon",
    },
  },
  defaultVariants: { variant: "navy", size: "md" },
});
