import { ApiBookRoute } from "@/components/kid/api-book-route";
import { BookDetailScreen } from "@/components/kid/book-detail";
import { USE_API } from "@/lib/kid-api-config";
import { pageMetadata } from "@/lib/metadata";
import { readerApi } from "@/lib/reader-api";
import { Id } from "@linooks/contracts";
import { notFound } from "next/navigation";

type BookParams = { params: Promise<{ locale: string; id: string }> };

export const generateMetadata = ({ params }: BookParams) =>
  pageMetadata(params, { title: "kidFlow.about", index: false });

export default async function BookPage({ params }: BookParams) {
  const { id } = await params;
  const parsed = Id.safeParse(/^[1-9]\d*$/.test(id) ? Number(id) : null);
  if (!parsed.success) notFound();
  if (USE_API) return <ApiBookRoute bookId={parsed.data} mode="book" />;
  const book = await readerApi.book(parsed.data);
  if (!book) notFound();
  return <BookDetailScreen book={book} />;
}
