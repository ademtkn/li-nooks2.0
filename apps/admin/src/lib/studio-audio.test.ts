import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeAudio } from "./book-form";
import { fileStem, matchByStem, splitNarrationFiles } from "./studio-audio";

test("bulk narration matches page names once and reports unmatched files", () => {
  const pages = [
    { id: "one", name: "page-1.png" },
    { id: "two", name: "page-2.webp" },
  ];
  const result = matchByStem(pages, [
    { name: "page-2.mp3" },
    { name: "page-2.m4a" },
    { name: "unknown.mp3" },
  ]);
  assert.equal(result.matched[0].pageId, "two");
  assert.deepEqual(result.unmatched, ["page-2.m4a", "unknown.mp3"]);
  assert.equal(fileStem("folder/page-1.MP3"), "page-1");
});

test("unsupported narration files are skipped without losing accepted files", () => {
  const result = splitNarrationFiles([
    { name: "page.mp3", type: "audio/mpeg" },
    { name: "notes.pdf", type: "application/pdf" },
  ]);
  assert.equal(result.narration.length, 1);
  assert.deepEqual(result.skipped, ["notes.pdf"]);
});

test("reloading a queued TTS draft does not claim that its preview finished", () => {
  const audio = normalizeAudio({
    fileName: "demo.wav",
    assetKey: "mock/demo.wav",
    queued: false,
    durationLabel: "0:02",
    source: "tts",
    ttsStatus: "queued",
  });
  assert.equal(audio?.ttsStatus, "idle");
});
