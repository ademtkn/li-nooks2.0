import { BooksView } from "@/components/views/books-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kitaplar" };

export default function BooksPage() {
  return <BooksView />;
}
