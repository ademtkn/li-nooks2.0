import assert from "node:assert/strict";
import { test } from "node:test";
import { BookUpsertRequest } from "@linooks/contracts";
import {
  type StudioForm,
  type StudioQuiz,
  collectQuizErrors,
  createQuestion,
  emptyForm,
} from "./book-form";
import { publicationBlockers, publicationChecks } from "./studio-preflight";

function readyForm(): StudioForm {
  return {
    ...emptyForm(),
    title: "Synthetic Admin Book",
    languageId: 1,
    levelId: 1,
    ageRating: "6-8",
    cover: { fileName: "cover.png", assetKey: "mock/cover.png", queued: false },
    pages: [
      {
        id: "page-1",
        name: "page-1.png",
        text: "Synthetic page",
        assetKey: "mock/page-1.png",
        queued: false,
        audio: null,
      },
    ],
  };
}

function quiz(count: number): StudioQuiz {
  return {
    title: "Synthetic quiz",
    points: "10",
    passingScore: "60",
    questions: Array.from({ length: count }, () => {
      const question = createQuestion("multiple_choice");
      return {
        ...question,
        text: "Which answer fits?",
        choices: question.choices.map((choice, index) => ({
          ...choice,
          text: `Option ${index + 1}`,
        })),
      };
    }),
  };
}

test("metadata contract validity alone cannot publish a book without cover and pages", () => {
  const form = readyForm();
  form.cover = null;
  form.pages = [];
  const metadata = {
    title: form.title,
    languageId: 1,
    levelId: 1,
    ageRating: "6-8",
    categoryIds: [],
    topicIds: [],
    authorId: null,
    publisher: null,
    year: null,
    description: form.description,
    coverAssetKey: null,
    seriesId: null,
    status: "published",
  };
  assert.equal(BookUpsertRequest.safeParse(metadata).success, true);
  assert.deepEqual(
    publicationBlockers(form, 1).map((check) => check.key),
    ["cover", "pages"],
  );
});

test("a readable image book can publish without optional audio or quiz", () => {
  assert.deepEqual(publicationBlockers(readyForm(), 1), []);
});

test("pending image or TTS processing blocks publication until ready", () => {
  const form = readyForm();
  form.pages[0].queued = true;
  assert.ok(publicationBlockers(form, 1).some((check) => check.key === "pages"));
  form.pages[0].queued = false;
  form.pages[0].audio = {
    fileName: "demo.wav",
    assetKey: "mock/demo.wav",
    queued: false,
    durationLabel: "0:02",
    source: "tts",
    ttsStatus: "queued",
  };
  assert.ok(publicationBlockers(form, 1).some((check) => check.key === "audio"));
  form.pages[0].audio.ttsStatus = "ready";
  assert.deepEqual(publicationBlockers(form, 1), []);
});

test("the shared quiz boundary accepts twenty questions and rejects twenty-one", () => {
  assert.deepEqual(collectQuizErrors(quiz(20), 1), {});
  assert.ok(collectQuizErrors(quiz(21), 1).questions);
});

test("every question needs exactly one correct answer before publishing", () => {
  const form = readyForm();
  form.quiz = quiz(1);
  for (const choice of form.quiz.questions[0].choices) choice.isCorrect = false;
  assert.ok(collectQuizErrors(form.quiz, 1)["q-0-correct"]);
  assert.ok(publicationBlockers(form, 1).some((check) => check.key === "quiz"));
  form.quiz.questions[0].choices[0].isCorrect = true;
  form.quiz.questions[0].choices[1].isCorrect = true;
  assert.ok(collectQuizErrors(form.quiz, 1)["q-0-correct"]);
});

test("blank question choices and out-of-range pass scores cannot pass preflight", () => {
  const draft = quiz(1);
  draft.questions[0].choices[0].text = " ";
  draft.passingScore = "101";
  const errors = collectQuizErrors(draft, 1);
  assert.ok(errors["q-0-c-0"]);
  assert.ok(errors.passingScore);
});

test("preflight points to the editor step that resolves each blocking issue", () => {
  const checks = publicationChecks(emptyForm(), 1);
  assert.equal(checks.find((check) => check.key === "metadata")?.step, 1);
  assert.equal(checks.find((check) => check.key === "pages")?.step, 2);
});
