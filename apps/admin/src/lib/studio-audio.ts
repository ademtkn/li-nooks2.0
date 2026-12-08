import type { PageAudio } from "@/lib/book-form";
import { signUpload } from "@/mocks/uploads";

export function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const remain = total % 60;
  return `${minutes}:${remain.toString().padStart(2, "0")}`;
}

/** Rough spoken length. Real TTS duration arrives with the Week 7 API. */
export function estimateTtsSeconds(text: string) {
  const chars = text.trim().length;
  return Math.min(20, Math.max(1, Math.round(chars / 12)));
}

export function fileStem(name: string) {
  const base = name.split(/[/\\]/).pop() ?? name;
  const dot = base.lastIndexOf(".");
  return (dot > 0 ? base.slice(0, dot) : base).trim().toLowerCase();
}

export function isNarrationFile(file: { name: string; type: string }) {
  if (/\.(mp3|m4a)$/i.test(file.name)) return true;
  return file.type === "audio/mpeg" || file.type === "audio/mp4" || file.type === "audio/x-m4a";
}

export function buildTtsAudio(
  pageName: string,
  pageId: string,
  durationLabel: string,
  status: "queued" | "ready",
): PageAudio {
  const stem = fileStem(pageName) || pageId;
  const unique = `${stem}-${Math.random().toString(36).slice(2, 7)}.wav`;
  const ticket = signUpload({ name: unique, type: "audio/wav", size: 2048 });
  return {
    fileName: `${stem}.wav`,
    assetKey: ticket.assetKey,
    queued: false,
    durationLabel,
    source: "tts",
    ttsStatus: status,
  };
}

export function buildUploadAudio(file: File, index: number): PageAudio {
  const ticket = signUpload({
    name: `${index}-${Date.now()}-${file.name}`,
    type: file.type || "audio/mpeg",
    size: file.size,
  });
  return {
    fileName: file.name,
    assetKey: ticket.assetKey,
    queued: ticket.queued,
    durationLabel: "…",
    source: "upload",
    ttsStatus: "ready",
  };
}

/** 16-bit mono WAV so the browser audio element can preview mock speech. */
export function mockSpeechWav(seconds: number) {
  const sampleRate = 8000;
  const samples = Math.max(1, Math.round(sampleRate * Math.min(20, Math.max(0.2, seconds))));
  const dataSize = samples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, dataSize, true);
  for (let index = 0; index < samples; index += 1) {
    const time = index / sampleRate;
    const sample = Math.sin(2 * Math.PI * 440 * time) * 0.25;
    view.setInt16(44 + index * 2, Math.round(sample * 32767), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function splitNarrationFiles<T extends { name: string; type: string }>(files: T[]) {
  const narration: T[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    if (isNarrationFile(file)) narration.push(file);
    else skipped.push(file.name);
  }
  return { narration, skipped };
}

export function matchByStem<T extends { name: string }>(
  pages: { id: string; name: string }[],
  files: T[],
) {
  const used = new Set<string>();
  const matched: { pageId: string; file: T }[] = [];
  const unmatched: string[] = [];
  for (const file of files) {
    const stem = fileStem(file.name);
    const page = pages.find((item) => stem && !used.has(item.id) && fileStem(item.name) === stem);
    if (!page) {
      unmatched.push(file.name);
      continue;
    }
    used.add(page.id);
    matched.push({ pageId: page.id, file });
  }
  return { matched, unmatched };
}
