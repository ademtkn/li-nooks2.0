import { SchoolsView } from "@/components/views/schools-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kurumlar" };

export default function SchoolsPage() {
  return <SchoolsView />;
}
