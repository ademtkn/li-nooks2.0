import { StatCard } from "@linooks/ui/components";
import { StoryIcon } from "../kid/kid-icons";

export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <StatCard
      label={label}
      value={value}
      icon={<StoryIcon kind="grid" className="h-5 w-5" />}
      className="h-full"
    />
  );
}
