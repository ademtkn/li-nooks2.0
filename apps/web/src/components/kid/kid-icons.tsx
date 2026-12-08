import type { ComponentProps } from "react";

export function StoryIcon({
  kind = "book",
  ...props
}: ComponentProps<"svg"> & {
  kind?: "book" | "star" | "check" | "cross" | "arrow" | "spark" | "coin" | "grid";
}) {
  const paths = {
    book: "M4 5.5C7 4 9.5 4 12 6c2.5-2 5-2 8-.5V20c-3-1.5-5.5-1.5-8 .5-2.5-2-5-2-8-.5V5.5ZM12 6v14.5",
    star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z",
    check: "m5 12 4 4L19 6",
    cross: "m6 6 12 12M18 6 6 18",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    spark: "m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z",
    coin: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM9 9h4a2 2 0 0 1 0 4h-2a2 2 0 0 0 0 4m1-10v10",
    grid: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[kind]} />
    </svg>
  );
}
