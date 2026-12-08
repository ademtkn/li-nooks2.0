import { BookListQuery, BookSummary, listResponse } from "@linooks/contracts";
import { mockBooks } from "../mocks/data";
import { demoSummary } from "../mocks/reader";

/** The bundled catalog shares the reader's actual page/audio/quiz availability. */
export function readingRoom(input: unknown, age?: string, quizOnly = false) {
  const query = BookListQuery.parse(input);
  const search = query.q?.trim().toLocaleLowerCase();
  const matching = mockBooks
    .map(demoSummary)
    .filter(
      (book) =>
        (!query.language || book.languageCode === query.language) &&
        (!query.level || book.levelCode === query.level) &&
        (!age || book.ageRating === age) &&
        (!quizOnly || book.hasQuiz) &&
        (!search || book.title.toLocaleLowerCase().includes(search)),
    );
  const start = (query.page - 1) * query.perPage;
  return listResponse(BookSummary).parse({
    data: matching.slice(start, start + query.perPage),
    meta: {
      ...query,
      total: matching.length,
      totalPages: Math.ceil(matching.length / query.perPage),
    },
  });
}
