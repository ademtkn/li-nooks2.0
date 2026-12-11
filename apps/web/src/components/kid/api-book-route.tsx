"use client";
import { useI18n } from "@/i18n/client";
import { KidApiError, kidApi } from "@/lib/kid-api-client";
import { kidApiText } from "@/lib/kid-api-copy";
import { useQuery } from "@tanstack/react-query";
import { ApiErrorNotice, ApiSessionGate, useKidApiSession } from "./api-session";
import { BookDetailScreen } from "./book-detail";
import { KidShell } from "./kid-shell";
import { QuizScreen } from "./quiz";
import { ReaderScreen } from "./reader";

export function ApiBookRoute({
  bookId,
  mode,
}: { bookId: number; mode: "book" | "reader" | "quiz" }) {
  return (
    <ApiSessionGate path={`/kid/${mode}/${bookId}`}>
      <ConnectedBook bookId={bookId} mode={mode} />
    </ApiSessionGate>
  );
}
function ConnectedBook({ bookId, mode }: { bookId: number; mode: "book" | "reader" | "quiz" }) {
  const { locale } = useI18n();
  const session = useKidApiSession();
  const query = useQuery({
    queryKey: ["connected", session.revision, session.kid?.id, "book-route", bookId, mode, locale],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const book = await kidApi.book(bookId, locale);
      const payload = mode === "quiz" ? await kidApi.quiz(bookId, locale) : null;
      if (
        payload &&
        (payload.quiz.bookId !== book.id ||
          payload.quiz.id !== book.quiz?.id ||
          payload.questions.length !== payload.quiz.questionCount ||
          !payload.questions.length)
      )
        throw new KidApiError("INTERNAL", "response");
      return { book, payload };
    },
  });
  if (query.data) {
    if (mode === "reader") return <ReaderScreen book={query.data.book} />;
    if (mode === "quiz" && query.data.payload)
      return <QuizScreen book={query.data.book} payload={query.data.payload} />;
    return <BookDetailScreen book={query.data.book} />;
  }
  return (
    <KidShell path={`/kid/${mode}/${bookId}`}>
      {query.isError ? (
        <ApiErrorNotice
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      ) : (
        <output className="block py-16 text-center">{kidApiText(locale, "loading")}</output>
      )}
    </KidShell>
  );
}
