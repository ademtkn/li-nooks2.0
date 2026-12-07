import { CoinSettingsView } from "@/components/views/coin-settings-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Coin" };

export default function CoinSettingsPage() {
  return <CoinSettingsView />;
}
