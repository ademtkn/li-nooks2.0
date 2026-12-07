import { CouponsView } from "@/components/views/coupons-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kuponlar" };

export default function CouponsPage() {
  return <CouponsView />;
}
