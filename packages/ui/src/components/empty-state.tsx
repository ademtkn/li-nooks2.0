import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import type { MascotPose } from "../mascot";
import { Mascot } from "./mascot";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  mascotPose?: MascotPose | null;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  mascotPose = "books",
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("lk-empty-state", className)}>
      {icon ? (
        <span aria-hidden="true">{icon}</span>
      ) : (
        mascotPose && <Mascot pose={mascotPose} width={96} />
      )}
      <h2 className="lk-empty-title">{title}</h2>
      {description && <p className="lk-empty-description">{description}</p>}
      {action}
    </div>
  );
}
