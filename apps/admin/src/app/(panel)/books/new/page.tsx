import { BookStudio } from "@/components/book-studio";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Book Studio" };

export default function NewBookPage() {
  return <BookStudio />;
}
