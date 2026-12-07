import { BookEditView } from "@/components/views/book-edit-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kitap" };

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookEditView bookId={id} />;
}
