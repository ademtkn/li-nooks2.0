import { WalletView } from "@/components/views/wallet-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cüzdan" };

export default function WalletPage() {
  return <WalletView />;
}
