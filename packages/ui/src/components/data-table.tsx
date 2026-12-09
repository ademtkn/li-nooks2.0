import type { Key, ReactNode } from "react";
import { cn } from "../lib/cn";

export interface DataTableColumn<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  align?: "left" | "center" | "right";
  rowHeader?: boolean;
}
export interface DataTableProps<Row> {
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => Key;
  emptyLabel: string;
  className?: string;
}

/** Native table semantics; row actions remain explicit links or buttons inside cells. */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  emptyLabel,
  className,
}: DataTableProps<Row>) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: The named horizontal scrolling region needs keyboard access.
    <section className={cn("lk-table-wrap", className)} aria-label={caption} tabIndex={0}>
      <table className="lk-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={column.align ? `lk-align-${column.align}` : undefined}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) =>
                column.rowHeader ? (
                  <th
                    key={column.key}
                    scope="row"
                    className={column.align ? `lk-align-${column.align}` : undefined}
                  >
                    {column.cell(row)}
                  </th>
                ) : (
                  <td
                    key={column.key}
                    className={column.align ? `lk-align-${column.align}` : undefined}
                  >
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="lk-table-empty">
                {emptyLabel}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
