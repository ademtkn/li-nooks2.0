import { cn } from "@/lib/cn";

/** Small owl mark. The full mascot stays on the public site. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8 text-brand-accent", className)}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <circle cx="12" cy="14" r="2.4" fill="#0F1520" />
      <circle cx="20" cy="14" r="2.4" fill="#0F1520" />
      <path d="M16 17.2 18 19.8 14 19.8Z" fill="#0F1520" />
    </svg>
  );
}
