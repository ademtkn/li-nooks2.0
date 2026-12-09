import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Card } from "./card";

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, detail, icon, className }: StatCardProps) {
  return (
    <Card className={cn("lk-stat", className)}>
      <div className="lk-stat-header">
        <dl>
          <dt className="lk-stat-label">{label}</dt>
          <dd className="lk-stat-value">{value}</dd>
        </dl>
        {icon && (
          <span className="lk-stat-icon" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      {detail && <p className="lk-stat-detail">{detail}</p>}
    </Card>
  );
}
