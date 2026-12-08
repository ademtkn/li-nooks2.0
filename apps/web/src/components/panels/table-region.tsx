import type { ReactNode } from "react";

export const dashboardTableClass =
  "w-full min-w-[680px] text-left text-sm [&_th]:px-4 [&_th]:py-4 [&_td]:px-4 [&_td]:py-4 [&_tbody_th]:font-semibold [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:text-[var(--lk-muted)]";
export const dashboardRowClass =
  "border-b border-[var(--lk-border)] last:border-b-0 hover:bg-[var(--lk-surface-muted)]";

export function DashboardTableHead({ columns }: { columns: string[] }) {
  return (
    <thead>
      <tr className="border-b border-[var(--lk-border)] bg-[var(--lk-surface-muted)]">
        {columns.map((column) => (
          <th key={column} scope="col">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/** Keyboard users can focus and scroll wide tables without moving the whole page. */
export function TableRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the horizontal table scroll area needs keyboard focus
      tabIndex={0}
      aria-label={label}
      className="overflow-x-auto rounded-xl border border-[var(--lk-border)]"
    >
      {children}
    </section>
  );
}
