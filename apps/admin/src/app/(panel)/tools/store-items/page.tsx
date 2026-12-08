import { StoreItemsView } from "@/components/views/store-items-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mağaza" };

export default function StoreItemsPage() {
  return <StoreItemsView />;
}
