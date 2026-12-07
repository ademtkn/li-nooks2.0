import { ReportsView } from "@/components/views/reports-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Raporlar" };

export default function ReportsPage() {
  return <ReportsView />;
}
