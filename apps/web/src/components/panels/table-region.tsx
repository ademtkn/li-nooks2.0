import type { ReactNode } from "react";

export const dashboardTableClass =
  "w-full min-w-[680px] text-left text-sm [&_th]:px-2 [&_th]:py-3 [&_td]:px-2 [&_td]:py-3";
export const dashboardRowClass = "border-b border-ln-line last:border-b-0";

export function DashboardTableHead({ columns }: { columns: string[] }) {
  return (
    <thead>
      <tr className="border-b-2 border-ln-line">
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
      className="overflow-x-auto rounded-card"
    >
      {children}
    </section>
  );
}
