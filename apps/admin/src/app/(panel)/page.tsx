import { DashboardView } from "@/components/views/dashboard-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Özet" };

export default function DashboardPage() {
  return <DashboardView />;
}
