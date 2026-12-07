import { PlansView } from "@/components/views/plans-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Planlar" };

export default function PlansPage() {
  return <PlansView />;
}
