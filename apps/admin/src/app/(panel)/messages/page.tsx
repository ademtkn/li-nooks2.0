import { MessagesView } from "@/components/views/messages-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mesajlar" };

export default function MessagesPage() {
  return <MessagesView />;
}
