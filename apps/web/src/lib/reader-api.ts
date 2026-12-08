import { mockReaderBook, mockReaderHome, mockReaderPages } from "@/mocks/reader";
import { BookDetail, BookPage, HomePayload, Id } from "@linooks/contracts";

/** Demo adapters for GET /home, /books/{id} and /books/{id}/pages. No auth or reading writes. */
export const readerApi = {
  async home(titles: Parameters<typeof mockReaderHome>[0]): Promise<HomePayload> {
    return HomePayload.parse(mockReaderHome(titles));
  },
  async book(id: number): Promise<BookDetail | null> {
    const book = mockReaderBook(Id.parse(id));
    return book ? BookDetail.parse(book) : null;
  },
  async pages(id: number, origin: string): Promise<BookPage[]> {
    const pages = mockReaderPages(Id.parse(id), origin);
    return BookPage.array().parse(pages ?? []);
  },
};
