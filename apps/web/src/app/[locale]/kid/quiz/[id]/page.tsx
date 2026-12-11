import { ApiBookRoute } from "@/components/kid/api-book-route";
import { QuizScreen } from "@/components/kid/quiz";
import { USE_API } from "@/lib/kid-api-config";
import { readLocale } from "@/lib/metadata";
import { quizApi } from "@/lib/quiz-api";
import { quizText } from "@/lib/quiz-copy";
import { readerApi } from "@/lib/reader-api";
import { Id } from "@linooks/contracts";
import { notFound } from "next/navigation";

type QuizParams = { params: Promise<{ locale: string; id: string }> };
export async function generateMetadata({ params }: QuizParams) {
  const locale = await readLocale(params);
  return { title: quizText(locale, "quizLabel"), robots: { index: false, follow: false } };
}

export default async function QuizPage({ params }: QuizParams) {
  const { id } = await params;
  const parsed = Id.safeParse(/^[1-9]\d*$/.test(id) ? Number(id) : null);
  if (!parsed.success) notFound();
  if (USE_API) return <ApiBookRoute bookId={parsed.data} mode="quiz" />;
  const [book, payload] = await Promise.all([
    readerApi.book(parsed.data),
    quizApi.load(parsed.data),
  ]);
  if (!book || !payload) notFound();
  return <QuizScreen book={book} payload={payload} />;
}
