import { ReaderScreen } from "@/components/kid/reader";
import { pageMetadata } from "@/lib/metadata";
import { readerApi } from "@/lib/reader-api";
import { Id } from "@linooks/contracts";
import { notFound } from "next/navigation";

type ReaderParams = { params: Promise<{ locale: string; id: string }> };

export const generateMetadata = ({ params }: ReaderParams) =>
  pageMetadata(params, { title: "reader.metaTitle", index: false });

export default async function ReaderPage({ params }: ReaderParams) {
  const { id } = await params;
  const parsed = Id.safeParse(/^[1-9]\d*$/.test(id) ? Number(id) : null);
  if (!parsed.success) notFound();
  const book = await readerApi.book(parsed.data);
  if (!book) notFound();
  return <ReaderScreen book={book} />;
}
