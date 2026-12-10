import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { KidPinRequest, Locale } from "@linooks/contracts";
import { argon2id, hash } from "argon2";
import { and, eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import {
  authors,
  bookCategories,
  bookPages,
  bookRevisions,
  bookTopics,
  books,
  categories,
  homeSectionBooks,
  homeSections,
  kids,
  languages,
  levels,
  publishers,
  series,
  storeItems,
  streaks,
  topics,
  users,
  words,
} from "../src/database/schema";
import { seedAvatars } from "./seed-week4";

export interface SeedContentOptions {
  parentId: string;
  kidPin: string;
  mediaDirectory?: string;
}

export interface SeedContentResult {
  kidIds: number[];
  bookIds: number[];
  draftBookId: number;
}

const titles: Record<Locale, string> = {
  ky: "Булут менен достук",
  ru: "Друзья облачка",
  en: "Friends of the Cloud",
};

const descriptions: Record<Locale, string> = {
  ky: "Кичинекей үкү менен булут чогуу урук эгип, ага кам көрүшөт. Бул — төрт беттик ойдон чыгарылган үлгү окуя.",
  ru: "Совёнок и облачко сажают семечко и заботятся о нём. Это вымышленная история на четыре страницы для демонстрации.",
  en: "A little owl and a cloud plant a seed and care for it together. An original fictional four-page story for development.",
};

const storyPages: Record<Locale, readonly string[]> = {
  ky: [
    "Кичинекей үкү терезени ачты. Адырлардын үстүндө аны булут күтүп турган. «Дүйнөнү чогуу кыдырып көрөлүчү?» — деди үкү.",
    "Жарык жол менен экөө токойго келишти. Дарактын жанынан үкү кичинекей урук тапты. «Чоң керемет кичинекей нерседен башталат», — деди булут.",
    "Достор көл жээгиндеги жумшак жерге урук эгишти. Булут ага бир аз жамгыр төктү. Үкү күн сайын келип, аны карап турду.",
    "Бир күнү таң эрте алтын түстүү гүл ачылды. Ага аарылар учуп келишти. Үкү жылмайды. Бир аз камкордук баарына жаңы үй тартуулады.",
  ],
  ru: [
    "Маленький совёнок открыл окно. Над холмами его ждало облачко. «Отправимся навстречу открытиям?» — спросил совёнок.",
    "По светлой тропинке они пришли в лес. Рядом с деревом совёнок нашёл маленькое семечко. «Большое чудо начинается с малого», — сказало облачко.",
    "У озера друзья посадили семечко в мягкую землю. Облачко подарило ему немного дождя. День за днём совёнок ждал и наблюдал.",
    "Однажды утром раскрылся золотой цветок. В гости прилетели пчёлы. Совёнок улыбнулся. Немного заботы — и у всех появился новый дом.",
  ],
  en: [
    "A little owl opened the window. A small cloud was waiting above the hills. ‘Shall we go exploring?’ asked the owl.",
    "They followed a bright path into the forest. The owl found a tiny seed beside a tree. ‘Something wonderful can start very small,’ said the cloud.",
    "At the lake, they planted the seed in the soft earth. The cloud shared a little rain. The owl waited and watched, day after day.",
    "One morning, a golden flower opened. Bees came to visit. The owl smiled. A little care had made a new home for everyone.",
  ],
};

const xml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[character] ?? character,
  );

const assetKey = (label: string): string =>
  `seed-${createHash("sha256").update(`linooks-original-synthetic:${label}`).digest("hex").slice(0, 32)}.svg`;

/** Trusted seed artwork contains no scripts, links, external resources or submitted XML. */
function artwork(position: number, title = ""): string {
  const flower = position === 4;
  const trees = position === 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 680" fill="none">
  <rect width="1000" height="680" rx="30" fill="${flower ? "#FFF6DB" : "#F1F8FD"}"/>
  <circle cx="830" cy="110" r="63" fill="#FFC83D"/>
  <path d="M0 405 235 190l230 215 210-165 325 230v210H0Z" fill="#8F8CFF" opacity=".3"/>
  <path d="M0 515c230-150 420-20 575-70s240-20 425 80v155H0Z" fill="#22A06B" opacity=".65"/>
  ${position === 3 ? '<path d="M0 435c330-70 630-80 1000 0v80H0Z" fill="#3DA4DC"/>' : ""}
  ${trees ? '<path d="M170 515V280m660 240V230" stroke="#B98450" stroke-width="30"/><path d="m170 170-105 240h210ZM830 120 710 400h240Z" fill="#22A06B"/>' : ""}
  <path d="m280 390-8-58 50 25c28-12 62-12 90 0l50-25-8 58c18 28 26 62 22 95-5 37-45 66-109 66s-104-29-109-66c-4-33 4-67 22-95Z" fill="#1F77A6"/>
  <ellipse cx="367" cy="465" rx="73" ry="65" fill="#FFF6DB"/>
  <circle cx="326" cy="410" r="37" fill="white"/><circle cx="408" cy="410" r="37" fill="white"/>
  <circle cx="334" cy="414" r="15" fill="#0F3A57"/><circle cx="416" cy="414" r="15" fill="#0F3A57"/>
  <path d="m354 440 13 20 13-20Z" fill="#EA792C"/>
  <path d="M285 470q-36-10-50-42m215 42q36-10 50-42" stroke="#1F77A6" stroke-width="27" stroke-linecap="round"/>
  <path d="M590 215c-30-10-32-53-1-64 6-47 68-60 94-19 34-18 70 7 68 39 40 4 41 58 2 61H609Z" fill="white"/>
  <path d="M641 182h1m54 0h1" stroke="#174D73" stroke-width="10" stroke-linecap="round"/>
  <path d="M658 202q12 13 24 0" stroke="#174D73" stroke-width="5" stroke-linecap="round"/>
  ${position === 3 ? '<path d="m626 269-7 21m45-17-7 21m45-17-7 21m-53 22-7 21m45-17-7 21" stroke="#3DA4DC" stroke-width="9" stroke-linecap="round"/>' : ""}
  ${position > 1 ? `<ellipse cx="630" cy="560" rx="70" ry="24" fill="#B98450"/><path d="M630 550v-${flower ? 145 : 30}" stroke="#22A06B" stroke-width="13" stroke-linecap="round"/>` : ""}
  ${flower ? '<g fill="#FFC83D"><ellipse cx="630" cy="355" rx="30" ry="54"/><ellipse cx="630" cy="445" rx="30" ry="54"/><ellipse cx="585" cy="400" rx="54" ry="30"/><ellipse cx="675" cy="400" rx="54" ry="30"/></g><circle cx="630" cy="400" r="35" fill="#EA792C"/>' : ""}
  ${title ? `<rect x="45" y="35" width="720" height="85" rx="18" fill="#174D73"/><text x="75" y="90" fill="white" font-size="36" font-weight="700" font-family="Arial,sans-serif">${xml(title)}</text>` : ""}
  </svg>`;
}

export async function seedContent<TSchema extends Record<string, unknown>>(
  db: PostgresJsDatabase<TSchema>,
  options: SeedContentOptions,
): Promise<SeedContentResult> {
  if (process.env.NODE_ENV === "production")
    throw new Error("Development content seed is disabled in production");
  const pin = KidPinRequest.shape.pin.parse(options.kidPin);
  const apiDirectory = resolve(__dirname, "..");
  const mediaDirectory = resolve(options.mediaDirectory ?? resolve(apiDirectory, ".runtime/media"));
  if (!mediaDirectory.startsWith(`${apiDirectory}${sep}`)) {
    throw new Error("Development seed media must stay inside apps/api");
  }
  await mkdir(mediaDirectory, { recursive: true, mode: 0o700 });
  await seedAvatars(db, mediaDirectory);
  const pageKeys = [1, 2, 3, 4].map((position) => assetKey(`page-${position}`));
  for (let index = 0; index < pageKeys.length; index += 1) {
    await writeFile(resolve(mediaDirectory, pageKeys[index]), artwork(index + 1), { mode: 0o600 });
  }
  const coverKeys = new Map<Locale, string>();
  for (const locale of Locale.options) {
    const key = assetKey(`cover-${locale}`);
    coverKeys.set(locale, key);
    await writeFile(resolve(mediaDirectory, key), artwork(4, titles[locale]), { mode: 0o600 });
  }
  const avatarKey = assetKey("avatar");
  await writeFile(resolve(mediaDirectory, avatarKey), artwork(1), { mode: 0o600 });
  const pinHash = await hash(pin, {
    type: argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  return db.transaction(async (tx) => {
    // References without natural unique keys remain idempotent even when two seeds run together.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('linooks:synthetic-content-seed'))`);
    const [parent] = await tx.select().from(users).where(eq(users.id, options.parentId));
    if (
      !parent ||
      parent.role !== "parent" ||
      parent.username !== "synthetic-parent" ||
      parent.email !== "synthetic@example.invalid"
    ) {
      throw new Error("Content seed requires the isolated synthetic parent account");
    }
    const now = new Date();
    const languageIds = new Map<Locale, number>();
    const languageNames: Record<Locale, string> = { ky: "Кыргызча", ru: "Русский", en: "English" };
    for (const locale of Locale.options) {
      const [language] = await tx
        .insert(languages)
        .values({ code: locale, name: languageNames[locale] })
        .onConflictDoUpdate({
          target: languages.code,
          set: { name: languageNames[locale], updatedAt: now },
        })
        .returning();
      languageIds.set(locale, language.id);
    }
    const [level] = await tx
      .insert(levels)
      .values({ code: "L1", title: "First adventures", minAge: 3, maxAge: 8 })
      .onConflictDoNothing({ target: levels.code })
      .returning();
    const levelId =
      level?.id ?? (await tx.select().from(levels).where(eq(levels.code, "L1")))[0].id;

    let [author] = await tx
      .select()
      .from(authors)
      .where(eq(authors.name, "Synthetic Story Studio"))
      .limit(1);
    if (!author)
      [author] = await tx.insert(authors).values({ name: "Synthetic Story Studio" }).returning();
    let [publisher] = await tx
      .select()
      .from(publishers)
      .where(eq(publishers.name, "Synthetic Li-Nooks Lab"))
      .limit(1);
    if (!publisher)
      [publisher] = await tx
        .insert(publishers)
        .values({ name: "Synthetic Li-Nooks Lab" })
        .returning();
    const categoryTitle: Record<Locale, string> = {
      ky: "Үлгү окуялар",
      ru: "Примеры историй",
      en: "Synthetic adventures",
    };
    let [category] = await tx
      .select()
      .from(categories)
      .where(eq(categories.title, categoryTitle))
      .limit(1);
    if (!category)
      [category] = await tx
        .insert(categories)
        .values({ title: categoryTitle, order: 0 })
        .returning();
    const topicTitle: Record<Locale, string> = {
      ky: "Камкордук",
      ru: "Забота",
      en: "Synthetic caring",
    };
    let [topic] = await tx.select().from(topics).where(eq(topics.title, topicTitle)).limit(1);
    if (!topic) [topic] = await tx.insert(topics).values({ title: topicTitle }).returning();

    const bookIds: number[] = [];
    for (const locale of Locale.options) {
      const languageId = languageIds.get(locale);
      const coverKey = coverKeys.get(locale);
      if (!languageId || !coverKey) throw new Error("Synthetic language reference missing");
      const seriesTitle = `Synthetic cloud stories (${locale})`;
      let [bookSeries] = await tx
        .select()
        .from(series)
        .where(and(eq(series.title, seriesTitle), eq(series.languageId, languageId)))
        .limit(1);
      if (!bookSeries)
        [bookSeries] = await tx
          .insert(series)
          .values({ title: seriesTitle, languageId })
          .returning();
      const values = {
        title: titles[locale],
        slug: `synthetic-cloud-friends-${locale}`,
        languageId,
        levelId,
        ageRating: "6-8",
        authorId: author.id,
        publisherId: publisher.id,
        year: 2026,
        description: descriptions,
        coverKey,
        readMinutes: 3,
        pageCount: 4,
        rating: 0,
        status: "published" as const,
        seriesId: bookSeries.id,
        publishedAt: now,
      };
      const [book] = await tx
        .insert(books)
        .values(values)
        .onConflictDoUpdate({ target: books.slug, set: { ...values, updatedAt: now } })
        .returning();
      bookIds.push(book.id);
      await tx
        .insert(bookCategories)
        .values({ bookId: book.id, categoryId: category.id })
        .onConflictDoNothing();
      await tx
        .insert(bookTopics)
        .values({ bookId: book.id, topicId: topic.id })
        .onConflictDoNothing();
      for (let index = 0; index < 4; index += 1) {
        const page = {
          bookId: book.id,
          position: index + 1,
          imageKey: pageKeys[index],
          text: storyPages[locale][index],
        };
        await tx
          .insert(bookPages)
          .values(page)
          .onConflictDoUpdate({
            target: [bookPages.bookId, bookPages.position],
            set: {
              ...page,
              audioKey: null,
              audioDurationMs: null,
              highlightMarks: null,
              updatedAt: now,
            },
          });
      }
      await tx
        .insert(bookRevisions)
        .values({
          bookId: book.id,
          version: 1,
          note: "Original synthetic development content",
          snapshot: { book: { ...book, status: "published", coverKey }, language: locale },
        })
        .onConflictDoUpdate({
          target: [bookRevisions.bookId, bookRevisions.version],
          set: { snapshot: { book: { ...book, status: "published", coverKey }, language: locale } },
          setWhere: eq(bookRevisions.note, "Original synthetic development content"),
        });
    }
    const englishId = languageIds.get("en");
    if (!englishId) throw new Error("Synthetic English reference missing");
    const [draft] = await tx
      .insert(books)
      .values({
        title: "Synthetic unpublished draft",
        slug: "synthetic-unpublished-draft",
        languageId: englishId,
        levelId,
        ageRating: "6-8",
        coverKey: null,
        pageCount: 0,
        status: "draft",
      })
      .onConflictDoUpdate({ target: books.slug, set: { status: "draft", updatedAt: now } })
      .returning();

    const shelfTitle = "Үлгү окуялар · Демо-истории · Demo stories";
    let [section] = await tx
      .select()
      .from(homeSections)
      .where(and(eq(homeSections.type, "popular"), eq(homeSections.title, shelfTitle)))
      .limit(1);
    if (!section)
      [section] = await tx
        .insert(homeSections)
        .values({ type: "popular", title: shelfTitle, order: 0 })
        .returning();
    for (const bookId of bookIds)
      await tx
        .insert(homeSectionBooks)
        .values({ sectionId: section.id, bookId })
        .onConflictDoNothing();

    let [avatar] = await tx
      .select()
      .from(storeItems)
      .where(and(eq(storeItems.kind, "avatar"), eq(storeItems.imageKey, "avatar-free-image1.png")))
      .limit(1);
    if (!avatar)
      [avatar] = await tx
        .insert(storeItems)
        .values({ kind: "avatar", name: "Synthetic Owl", imageKey: avatarKey, price: 0 })
        .returning();
    const kidIds: number[] = [];
    for (const name of ["Synthetic Reader A", "Synthetic Reader B"]) {
      let [kid] = await tx
        .select()
        .from(kids)
        .where(and(eq(kids.parentId, parent.id), eq(kids.name, name)))
        .limit(1);
      if (kid)
        [kid] = await tx
          .update(kids)
          .set({ pinHash, avatarId: avatar.id, status: "active", updatedAt: now })
          .where(eq(kids.id, kid.id))
          .returning();
      else
        [kid] = await tx
          .insert(kids)
          .values({
            parentId: parent.id,
            name,
            avatarId: avatar.id,
            birthYear: 2018,
            levelId,
            pinHash,
          })
          .returning();
      kidIds.push(kid.id);
      await tx.insert(streaks).values({ kidId: kid.id }).onConflictDoNothing();
    }
    let [word] = await tx.select().from(words).where(eq(words.word, "cloud")).limit(1);
    if (!word)
      [word] = await tx
        .insert(words)
        .values({
          word: "cloud",
          definition: {
            ky: "Асманды каптаган майда суу тамчылары.",
            ru: "Множество маленьких капель воды в небе.",
            en: "A group of tiny water drops in the sky.",
          },
          imageUrl: pageKeys[0],
          levelId,
        })
        .returning();
    return { kidIds, bookIds, draftBookId: draft.id };
  });
}
