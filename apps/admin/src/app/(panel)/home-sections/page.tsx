import { HomeSectionsView } from "@/components/views/home-sections-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ana sayfa" };

export default function HomeSectionsPage() {
  return <HomeSectionsView />;
}
