import { Card } from "@linooks/ui/components";

export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-5">
      <dt className="text-sm font-bold text-ln-navy/80">{label}</dt>
      <dd className="text-3xl font-black">{value}</dd>
    </Card>
  );
}
