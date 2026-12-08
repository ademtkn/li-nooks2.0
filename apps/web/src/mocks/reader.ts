import type { BookDetail, BookPage, BookSummary, HomePayload, Locale } from "@linooks/contracts";
import { mockBooks, mockHome } from "./data";

/** Original sample story; every person and event is fictional. No API writes occur. */
const story: Record<Locale, readonly string[]> = {
  en: [
    "A little owl opened the window. A small cloud was waiting above the hills. ‘Shall we go exploring?’ asked the owl.",
    "They followed a bright path into the forest. The owl found a tiny seed beside a tree. ‘Something wonderful can start very small,’ said the cloud.",
    "At the lake, they planted the seed in the soft earth. The cloud shared a little rain. The owl waited and watched, day after day.",
    "One morning, a golden flower opened. Bees came to visit. The owl smiled. A little care had made a new home for everyone.",
  ],
  ru: [
    "Маленький совёнок открыл окно. Над холмами его ждало облачко. «Отправимся навстречу открытиям?» — спросил совёнок.",
    "По светлой тропинке они пришли в лес. Рядом с деревом совёнок нашёл маленькое семечко. «Большое чудо начинается с малого», — сказало облачко.",
    "У озера друзья посадили семечко в мягкую землю. Облачко подарило ему немного дождя. День за днём совёнок ждал и наблюдал.",
    "Однажды утром раскрылся золотой цветок. В гости прилетели пчёлы. Совёнок улыбнулся. Немного заботы — и у всех появился новый дом.",
  ],
  ky: [
    "Кичинекей үкү терезени ачты. Адырлардын үстүндө аны булут күтүп турган. «Дүйнөнү чогуу кыдырып көрөлүчү?» — деди үкү.",
    "Жарык жол менен экөө токойго келишти. Дарактын жанынан үкү кичинекей урук тапты. «Чоң керемет кичинекей нерседен башталат», — деди булут.",
    "Достор көл жээгиндеги жумшак жерге урук эгишти. Булут ага бир аз жамгыр төктү. Үкү күн сайын келип, аны карап турду.",
    "Бир күнү таң эрте алтын түстүү гүл ачылды. Ага аарылар учуп келишти. Үкү жылмайды. Бир аз камкордук баарына жаңы үй тартуулады.",
  ],
};

const description: Record<Locale, string> = {
  en: "Try a four-page sample adventure about a little owl, a cloud and the things we can grow together. This demo story is shared by the sample books.",
  ru: "Познакомься с читалкой в истории на четыре страницы о совёнке, облачке и заботе. Во всех демонстрационных книгах используется эта история.",
  ky: "Кичинекей үкү, булут жана камкордук жөнүндө төрт беттик окуя менен окуу терезесин байкап көр. Бул окуя бардык демо-китептерде бирдей.",
};

export function demoSummary(book: BookSummary): BookSummary {
  return {
    ...book,
    pageCount: 4,
    readMinutes: 3,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: book.hasQuiz,
  };
}

export function mockReaderHome(titles: { popular: string; new: string }): HomePayload {
  const home = mockHome(titles);
  return {
    ...home,
    continueReading: home.continueReading ? demoSummary(home.continueReading) : null,
    sections: home.sections.map((section) => ({
      ...section,
      books: section.books.map(demoSummary),
    })),
  };
}

export function mockReaderBook(id: number): BookDetail | null {
  const book = mockBooks.find((item) => item.id === id);
  if (!book) return null;
  return {
    ...demoSummary(book),
    description,
    author: null,
    publisher: null,
    year: null,
    categories: [],
    topics: [],
    quiz: book.hasQuiz ? { id: book.id * 100 + 99, questionCount: 3 } : null,
    seriesTitle: null,
  };
}

/** `origin` is the current web origin; only these local demo illustrations are public. */
export function mockReaderPages(id: number, origin: string): BookPage[] | null {
  const book = mockReaderBook(id);
  if (!book) return null;
  return story[book.languageCode].map((text, index) => ({
    position: index + 1,
    imageUrl: new URL(`/reader/demo-${index + 1}.svg`, origin).href,
    text,
    audioUrl: null,
    audioDurationMs: null,
    highlightMarks: null,
  }));
}
