import { AppVersionsView } from "@/components/views/app-versions-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sürümler" };

export default function AppVersionsPage() {
  return <AppVersionsView />;
}
