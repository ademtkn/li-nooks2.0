import { mockReaderBook, mockReaderHome, mockReaderPages } from "@/mocks/reader";
import { BookDetail, BookPage, HomePayload, Id, type Locale } from "@linooks/contracts";

import { kidApi } from "./kid-api-client";
import { USE_API } from "./kid-api-config";

/** Mode-switched adapters for GET /home, /books/{id} and /books/{id}/pages. No auth or reading writes. */
export const readerApi = {
  async home(
    titles: Parameters<typeof mockReaderHome>[0],
    locale: Locale = "en",
  ): Promise<HomePayload> {
    if (USE_API) return kidApi.home(locale);
    return HomePayload.parse(mockReaderHome(titles));
  },
  async book(id: number, locale: Locale = "en"): Promise<BookDetail | null> {
    if (USE_API) return kidApi.book(id, locale);
    const book = mockReaderBook(Id.parse(id));
    return book ? BookDetail.parse(book) : null;
  },
  async pages(id: number, origin: string, locale: Locale = "en"): Promise<BookPage[]> {
    if (USE_API) return kidApi.pages(id, locale);
    const pages = mockReaderPages(Id.parse(id), origin);
    return BookPage.array().parse(pages ?? []);
  },
};
