import {
  BookDetail,
  BookPage,
  BookSummary,
  Category,
  HomePayload,
  Level,
  QuizQuestionsPayload,
  SearchResult,
  VideoItem,
  WordEntry,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { BookRecord, KidRecord } from "../../database/schema";
import type { MediaService } from "../media/media.service";
import type { BookRow, BooksRepo } from "./books.repo";
import { BooksService } from "./books.service";

const now = new Date("2026-12-01T00:00:00.000Z");
const parentId = "00000000-0000-4000-8000-000000000021";

const book: BookRecord = {
  id: 11,
  title: "Synthetic Cloud Friends",
  slug: "synthetic-cloud-friends",
  languageId: 1,
  levelId: 1,
  ageRating: "6-8",
  authorId: 2,
  publisherId: 3,
  year: 2026,
  description: {
    en: "A fictional adventure.",
    ru: "Вымышленная история.",
    ky: "Ойдон чыгарылган окуя.",
  },
  coverKey: "private-cover.svg",
  readMinutes: 3,
  pageCount: 4,
  rating: 4.5,
  status: "published",
  seriesId: 4,
  publishedAt: now,
  createdAt: now,
  updatedAt: now,
};

const bookRow: BookRow = {
  book,
  languageCode: "ky",
  levelCode: "L1",
  authorName: "Synthetic Author",
  publisherName: "Synthetic Publisher",
  seriesTitle: "Synthetic Series",
  hasAudio: true,
  hasQuiz: true,
};

const category: Awaited<ReturnType<BooksRepo["categories"]>>["rows"][number] = {
  id: 5,
  title: { en: "Adventures", ru: "Приключения", ky: "Укмуштуу окуялар" },
  iconUrl: "private-category.svg",
  order: 2,
  createdAt: now,
  updatedAt: now,
};

const kid: KidRecord = {
  id: 6,
  parentId,
  name: "Synthetic Reader",
  avatarId: null,
  wallpaperId: null,
  birthYear: 2018,
  levelId: 1,
  classCode: null,
  pinHash: "$argon2id$synthetic-hash-never-sent-to-client",
  coinsBalance: 0,
  status: "active",
  createdAt: now,
  updatedAt: now,
};

const page: Awaited<ReturnType<BooksRepo["pages"]>>[number] = {
  id: 7,
  bookId: book.id,
  position: 1,
  imageKey: "private-page.svg",
  text: "A synthetic owl found a seed.",
  audioKey: "private-audio.mp3",
  audioDurationMs: 2_000,
  highlightMarks: [{ startMs: 0, endMs: 500, text: "A synthetic owl" }],
  createdAt: now,
  updatedAt: now,
};

const quiz: NonNullable<Awaited<ReturnType<BooksRepo["quiz"]>>> = {
  quiz: {
    id: 8,
    bookId: book.id,
    creatorId: parentId,
    title: "Synthetic story quiz",
    points: 10,
    passingScore: 60,
    createdAt: now,
    updatedAt: now,
  },
  questions: [
    {
      id: 9,
      quizId: 8,
      position: 1,
      type: "multiple_choice",
      text: "What did the owl find?",
      imageUrl: "private-question.svg",
      createdAt: now,
      updatedAt: now,
    },
  ],
  choices: [
    { id: 10, questionId: 9, text: "A seed", position: 1 },
    { id: 12, questionId: 9, text: "A mountain", position: 2 },
  ],
};

const signedUrl = (key: string): string =>
  `https://media.example.test/capability/${Buffer.from(key).toString("base64url")}?expires=2000000000&signature=synthetic`;

describe("BooksService", () => {
  let service: BooksService;
  let repo: jest.Mocked<
    Pick<
      BooksRepo,
      | "list"
      | "find"
      | "pages"
      | "bookCategories"
      | "bookTopics"
      | "quiz"
      | "categories"
      | "levels"
      | "sections"
      | "sectionBooks"
      | "continueReading"
      | "videos"
      | "word"
    >
  >;
  let media: jest.Mocked<Pick<MediaService, "sign" | "signNullable">>;

  beforeEach(() => {
    repo = {
      list: jest.fn().mockResolvedValue({ rows: [bookRow], total: 1 }),
      find: jest.fn().mockResolvedValue(bookRow),
      pages: jest.fn().mockResolvedValue([page]),
      bookCategories: jest.fn().mockResolvedValue([{ category }]),
      bookTopics: jest
        .fn()
        .mockResolvedValue([{ title: { en: "Friendship", ru: "Дружба", ky: "Достук" } }]),
      quiz: jest.fn().mockResolvedValue(quiz),
      categories: jest.fn().mockResolvedValue({ rows: [category], total: 1 }),
      levels: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 1,
            code: "L1",
            title: "Synthetic level",
            minAge: 3,
            maxAge: 8,
            createdAt: now,
            updatedAt: now,
          },
        ],
        total: 1,
      }),
      sections: jest.fn().mockResolvedValue([]),
      sectionBooks: jest.fn().mockResolvedValue([]),
      continueReading: jest.fn().mockResolvedValue(undefined),
      videos: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
      word: jest.fn().mockResolvedValue(undefined),
    };
    const sign = jest.fn((key: string) => signedUrl(key));
    media = {
      sign,
      signNullable: jest.fn((key: string | null | undefined) => (key == null ? null : sign(key))),
    };
    service = new BooksService(repo as unknown as BooksRepo, media as unknown as MediaService);
  });

  function expectNoInternalFields(value: unknown) {
    const output = JSON.stringify(value);
    for (const field of [
      "coverKey",
      "imageKey",
      "audioKey",
      "passwordHash",
      "pinHash",
      "creatorId",
      "createdAt",
      "updatedAt",
      "isCorrect",
      "is_correct",
    ]) {
      expect(output).not.toContain(`"${field}"`);
    }
    for (const key of [
      "private-cover.svg",
      "private-page.svg",
      "private-audio.mp3",
      "private-category.svg",
      "private-question.svg",
    ]) {
      expect(output).not.toContain(key);
    }
  }

  it("maps list rows into paginated contract summaries with signed covers", async () => {
    repo.list.mockResolvedValue({ rows: [bookRow], total: 5 });
    const query = { page: 2, perPage: 2, language: "ky" as const, q: "Cloud" };
    const result = await service.list(query);
    listResponse(BookSummary).parse(result);
    expect(repo.list).toHaveBeenCalledWith(query);
    expect(result.meta).toEqual({ page: 2, perPage: 2, total: 5, totalPages: 3 });
    expect(result.data[0]).toMatchObject({
      id: book.id,
      coverUrl: signedUrl("private-cover.svg"),
      hasParentVoice: false,
      status: "published",
    });
    expect(media.sign).toHaveBeenCalledWith("private-cover.svg");
    expectNoInternalFields(result);
  });

  it("returns an empty list with zero total pages", async () => {
    repo.list.mockResolvedValue({ rows: [], total: 0 });
    const result = await service.list({ page: 1, perPage: 20 });
    expect(result).toEqual({ data: [], meta: { page: 1, perPage: 20, total: 0, totalPages: 0 } });
    expect(media.sign).not.toHaveBeenCalled();
  });

  it("returns contract details, localized topics and signed category images", async () => {
    const result = await service.detail(book.id, "ky");
    BookDetail.parse(result);
    expect(result).toMatchObject({
      author: { id: 2, name: "Synthetic Author" },
      publisher: "Synthetic Publisher",
      topics: ["Достук"],
      seriesTitle: "Synthetic Series",
      quiz: { id: quiz.quiz.id, questionCount: 1 },
    });
    expect(result.categories[0].iconUrl).toBe(signedUrl("private-category.svg"));
    expectNoInternalFields(result);
  });

  it("keeps absent optional book relationships null", async () => {
    repo.find.mockResolvedValue({
      ...bookRow,
      book: { ...book, authorId: null, publisherId: null, seriesId: null, description: null },
      authorName: null,
      publisherName: null,
      seriesTitle: null,
      hasQuiz: false,
    });
    repo.quiz.mockResolvedValue(undefined);
    const result = await service.detail(book.id, "en");
    expect(result.author).toBeNull();
    expect(result.publisher).toBeNull();
    expect(result.seriesTitle).toBeNull();
    expect(result.description).toBeNull();
    expect(result.quiz).toBeNull();
  });

  it.each(["detail", "pages", "quiz"] as const)(
    "returns not-found for %s when the repository has no published book",
    async (method) => {
      repo.find.mockResolvedValue(undefined);
      const action = method === "detail" ? service.detail(999, "en") : service[method](999);
      await expect(action).rejects.toBeInstanceOf(NotFoundException);
      expect(media.sign).not.toHaveBeenCalled();
    },
  );

  it("signs image and audio capabilities for reader pages and keeps highlight timing", async () => {
    const result = await service.pages(book.id);
    BookPage.array().parse(result);
    expect(result[0]).toEqual({
      position: 1,
      imageUrl: signedUrl("private-page.svg"),
      audioUrl: signedUrl("private-audio.mp3"),
      audioDurationMs: 2_000,
      highlightMarks: page.highlightMarks,
      text: page.text,
    });
    expect(repo.find).toHaveBeenCalledWith(book.id);
    expect(repo.pages).toHaveBeenCalledWith(book.id);
    expectNoInternalFields(result);
  });

  it("supports pages without narration or highlight metadata", async () => {
    repo.pages.mockResolvedValue([
      { ...page, audioKey: null, audioDurationMs: null, highlightMarks: null, text: null },
    ]);
    const [result] = await service.pages(book.id);
    expect(result.audioUrl).toBeNull();
    expect(result.audioDurationMs).toBeNull();
    expect(result.highlightMarks).toBeNull();
    expect(result.text).toBeNull();
  });

  it("returns paginated categories with signed optional icons", async () => {
    const result = await service.categories({ page: 1, perPage: 10 });
    listResponse(Category).parse(result);
    expect(result.data[0].iconUrl).toBe(signedUrl("private-category.svg"));
    expect(repo.categories).toHaveBeenCalledWith({ page: 1, perPage: 10 });
    expectNoInternalFields(result);
    expect(service.category({ ...category, iconUrl: null }).iconUrl).toBeNull();
  });

  it("returns levels without database timestamps", async () => {
    const result = await service.levels({ page: 1, perPage: 10 });
    listResponse(Level).parse(result);
    expect(result.data).toEqual([
      { id: 1, code: "L1", title: "Synthetic level", minAge: 3, maxAge: 8 },
    ]);
    expectNoInternalFields(result);
  });

  it("builds the child home with continuation and the child's level shelf", async () => {
    repo.sections.mockResolvedValue([
      {
        id: 1,
        type: "popular",
        title: "Popular",
        order: 1,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        type: "by_level",
        title: "Your level",
        order: 2,
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
    ]);
    repo.sectionBooks.mockResolvedValue([{ bookId: book.id }]);
    repo.continueReading.mockResolvedValue({ bookId: book.id });
    const anotherLevel: BookRow = {
      ...bookRow,
      book: { ...book, id: 22, levelId: 2 },
      levelCode: "L2",
    };
    repo.list.mockResolvedValue({ rows: [bookRow, anotherLevel], total: 2 });
    const result = await service.home(kid, "ky");
    HomePayload.parse(result);
    expect(result.greetingName).toBe(kid.name);
    expect(result.continueReading?.id).toBe(book.id);
    expect(result.sections[0].books).toHaveLength(2);
    expect(result.sections[1].books.map((item) => item.id)).toEqual([book.id]);
    expect(repo.continueReading).toHaveBeenCalledWith(kid.id);
    expect(repo.list).toHaveBeenCalledWith(
      expect.objectContaining({ language: "ky", section: "by_level" }),
      [book.id],
      kid.levelId,
    );
    expectNoInternalFields(result);
  });

  it("supports a new child without history or home sections", async () => {
    const result = await service.home(kid, "en");
    expect(result).toEqual({ greetingName: kid.name, continueReading: null, sections: [] });
    expect(repo.find).not.toHaveBeenCalled();
  });

  it("trims search text and returns only public book and category contracts", async () => {
    const result = await service.search({ page: 8, perPage: 99, q: "  Cloud  " }, "ky");
    SearchResult.parse(result);
    expect(repo.list).toHaveBeenCalledWith({ page: 1, perPage: 20, q: "Cloud" });
    expect(repo.categories).toHaveBeenCalledWith({ page: 1, perPage: 20 }, "Cloud", "ky");
    expectNoInternalFields(result);
  });

  it.each([undefined, "", "   "])("rejects empty search text (%s)", async (q) => {
    await expect(service.search({ page: 1, perPage: 20, q }, "en")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repo.list).not.toHaveBeenCalled();
    expect(repo.categories).not.toHaveBeenCalled();
  });

  it("signs both thumbnail and stream media for paginated videos", async () => {
    repo.videos.mockResolvedValue({
      rows: [
        {
          id: 25,
          title: "Synthetic clip",
          thumbnailKey: "private-thumbnail.png",
          streamUrl: "private-stream.mp4",
          durationSec: 30,
          ageRating: "6-8",
          status: "active",
          createdAt: now,
          updatedAt: now,
        },
      ],
      total: 1,
    });
    const result = await service.videos({ page: 1, perPage: 20 });
    listResponse(VideoItem).parse(result);
    expect(result.data[0]).toEqual({
      id: 25,
      title: "Synthetic clip",
      thumbnailUrl: signedUrl("private-thumbnail.png"),
      streamUrl: signedUrl("private-stream.mp4"),
      durationSec: 30,
      ageRating: "6-8",
    });
    expect(media.sign).toHaveBeenCalledWith("private-thumbnail.png");
    expect(media.sign).toHaveBeenCalledWith("private-stream.mp4");
    expectNoInternalFields(result);
  });

  it("normalizes a dictionary word and signs optional image and pronunciation", async () => {
    repo.word.mockResolvedValue({
      entry: {
        id: 26,
        word: "élan",
        definition: { en: "Synthetic word", ru: "Учебное слово", ky: "Үлгү сөз" },
        imageUrl: "private-word.svg",
        pronunciationUrl: "private-word.mp3",
        levelId: 1,
        createdAt: now,
        updatedAt: now,
      },
      levelCode: "L1",
    });
    const result = await service.word("  e\u0301lan  ");
    WordEntry.parse(result);
    expect(repo.word).toHaveBeenCalledWith("élan");
    expect(result.imageUrl).toBe(signedUrl("private-word.svg"));
    expect(result.pronunciationUrl).toBe(signedUrl("private-word.mp3"));
    expect(result.level).toBe("L1");
    expectNoInternalFields(result);
  });

  it("returns not-found for an unknown dictionary word", async () => {
    await expect(service.word("missing")).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each(["   ", "x".repeat(121)])(
    "rejects invalid dictionary input before querying",
    async (word) => {
      await expect(service.word(word)).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.word).not.toHaveBeenCalled();
    },
  );

  it("returns quiz choices without correctness flags or internal question references", async () => {
    const correctChoice = { ...quiz.choices[0], isCorrect: true, is_correct: true };
    const wrongChoice = { ...quiz.choices[1], isCorrect: false, is_correct: false };
    repo.quiz.mockResolvedValue({ ...quiz, choices: [correctChoice, wrongChoice] });
    const result = await service.quiz(book.id);
    QuizQuestionsPayload.parse(result);
    expect(result.quiz).toEqual({
      id: quiz.quiz.id,
      bookId: book.id,
      title: quiz.quiz.title,
      questionCount: 1,
      points: 10,
      passingScore: 60,
    });
    expect(result.questions[0].imageUrl).toBe(signedUrl("private-question.svg"));
    expect(result.questions[0].choices).toEqual([
      { id: 10, text: "A seed" },
      { id: 12, text: "A mountain" },
    ]);
    expectNoInternalFields(result);
    expect(JSON.stringify(result)).not.toContain("questionId");
  });

  it("returns not-found for a book without a quiz or with an empty quiz", async () => {
    repo.quiz
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({ ...quiz, questions: [], choices: [] });
    await expect(service.quiz(book.id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.quiz(book.id)).rejects.toBeInstanceOf(NotFoundException);
  });
});
