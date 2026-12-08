"use client";

import { SignedDropzone } from "@/components/signed-dropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PageAudio, StudioPage } from "@/lib/book-form";
import {
  buildTtsAudio,
  buildUploadAudio,
  estimateTtsSeconds,
  formatDuration,
  matchByStem,
  mockSpeechWav,
  splitNarrationFiles,
} from "@/lib/studio-audio";
import { delay } from "@/mocks/delay";
import type { UploadTicket } from "@/mocks/uploads";
import { useEffect, useRef, useState } from "react";

const CAPTION_TRACK =
  "data:text/vtt;charset=utf-8,WEBVTT%0A%0A00:00.000%20-->%2000:20.000%0AMock%20ses.%20Metin%20sayfa%20kart%C4%B1ndad%C4%B1r.";

const WAVE_BARS = [
  { id: "b1", height: 30 },
  { id: "b2", height: 55 },
  { id: "b3", height: 40 },
  { id: "b4", height: 80 },
  { id: "b5", height: 48 },
  { id: "b6", height: 70 },
  { id: "b7", height: 36 },
  { id: "b8", height: 62 },
  { id: "b9", height: 44 },
  { id: "b10", height: 76 },
  { id: "b11", height: 34 },
  { id: "b12", height: 58 },
];

function audioStatus(audio: PageAudio) {
  if (audio.source === "tts" && audio.ttsStatus === "queued") return "Kuyrukta";
  if (audio.source === "tts" && audio.ttsStatus === "idle") return "Bekliyor";
  if (audio.queued) return "Kuyrukta";
  return "Hazır";
}

function audioTone(audio: PageAudio): "good" | "warn" | "neutral" {
  if (audioStatus(audio) === "Hazır") return "good";
  if (audioStatus(audio) === "Kuyrukta") return "warn";
  return "neutral";
}

export function StudioAudio({
  pages,
  audioUrls,
  onAudio,
  onFinish,
  onDuration,
  onAudioUrl,
}: {
  pages: StudioPage[];
  audioUrls: Record<string, string>;
  onAudio: (pageId: string, audio: PageAudio) => void;
  onFinish: (pageId: string, assetKey: string) => void;
  onDuration: (pageId: string, assetKey: string, durationLabel: string) => void;
  onAudioUrl: (pageId: string, url: string) => void;
}) {
  const alive = useRef(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const pagesRef = useRef(pages);
  const onAudioUrlRef = useRef(onAudioUrl);
  const onFinishRef = useRef(onFinish);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  pagesRef.current = pages;
  onAudioUrlRef.current = onAudioUrl;
  onFinishRef.current = onFinish;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    const pending = pagesRef.current.filter(
      (page) => page.audio?.source === "tts" && page.audio.ttsStatus === "queued",
    );
    let cancel = false;
    if (pending.length > 0) {
      void (async () => {
        for (const page of pending) {
          const audio = page.audio;
          if (!audio) continue;
          await delay(450);
          if (cancel || !alive.current) return;
          const seconds = estimateTtsSeconds(page.text);
          onAudioUrlRef.current(page.id, URL.createObjectURL(mockSpeechWav(seconds)));
          onFinishRef.current(page.id, audio.assetKey);
        }
      })();
    }
    return () => {
      cancel = true;
    };
  }, []);

  function measure(file: Blob, pageId: string, assetKey: string) {
    const url = URL.createObjectURL(file);
    onAudioUrl(pageId, url);
    const probe = document.createElement("audio");
    probe.preload = "metadata";
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration)) {
        onDuration(pageId, assetKey, formatDuration(probe.duration));
      }
      probe.src = "";
    };
  }

  async function narratePage(page: StudioPage) {
    if (!page.text.trim()) {
      setMessage(`«${page.name}» metni boş. Seslendirme atlandı.`);
      return;
    }
    const seconds = estimateTtsSeconds(page.text);
    const audio = buildTtsAudio(page.name, page.id, formatDuration(seconds), "queued");
    onAudio(page.id, audio);
    await delay(450);
    if (!alive.current) return;
    onAudioUrl(page.id, URL.createObjectURL(mockSpeechWav(seconds)));
    onFinish(page.id, audio.assetKey);
  }

  async function narrateAll() {
    const targets = pages.filter((page) => page.text.trim());
    const skipped = pages.length - targets.length;
    if (targets.length === 0) {
      setMessage("Seslendirilecek metin yok. Önce sayfa metnini yazın.");
      return;
    }
    setBusy(true);
    setMessage(null);
    const queued = targets.map((page) => {
      const seconds = estimateTtsSeconds(page.text);
      const audio = buildTtsAudio(page.name, page.id, formatDuration(seconds), "queued");
      return { page, audio, seconds };
    });
    for (const item of queued) onAudio(item.page.id, item.audio);
    for (const item of queued) {
      await delay(300);
      if (!alive.current) return;
      onAudioUrl(item.page.id, URL.createObjectURL(mockSpeechWav(item.seconds)));
      onFinish(item.page.id, item.audio.assetKey);
    }
    if (!alive.current) return;
    setBusy(false);
    setMessage(
      `${queued.length} sayfa için test tonu hazır; üretim seslendirmesi bağlı değil. ${skipped} boş sayfa atlandı.`,
    );
  }

  function onUpload(page: StudioPage, ticket: UploadTicket, file: File) {
    if (!/\.(mp3|m4a)$/i.test(file.name)) {
      setMessage("Yalnızca MP3 veya M4A yükleyin.");
      return;
    }
    const audio = buildUploadAudio(
      file,
      pages.findIndex((item) => item.id === page.id),
    );
    audio.queued = ticket.queued;
    audio.assetKey = ticket.assetKey;
    onAudio(page.id, audio);
    measure(file, page.id, audio.assetKey);
    setMessage(`«${file.name}» yerel önizlemeye eklendi. Dosya sunucuya gönderilmedi.`);
  }

  function onBulk(list: File[]) {
    const { narration, skipped } = splitNarrationFiles(list);
    const { matched, unmatched } = matchByStem(pages, narration);
    matched.forEach((item, index) => {
      const audio = buildUploadAudio(item.file, index);
      onAudio(item.pageId, audio);
      measure(item.file, item.pageId, audio.assetKey);
    });
    const parts = [`${matched.length} dosya sayfa adıyla eşleşti.`];
    if (unmatched.length > 0) parts.push(`Eşleşmeyen: ${unmatched.join(", ")}.`);
    if (skipped.length > 0) parts.push(`Ses değil, atlandı: ${skipped.join(", ")}.`);
    setMessage(parts.join(" "));
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Ses</h2>
        <p className="max-w-2xl text-sm text-slate-600">
          Her sayfaya MP3 veya M4A yükleyin ya da TTS demosunu deneyin. Demo yalnızca tarayıcıda
          test tonu çalar; konuşma üretmez, gerçek ses dosyası göndermez ve ücretli işlem başlatmaz.
          Dalga formu temsili bir önizlemedir.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={busy || pages.length === 0}
          onClick={() => void narrateAll()}
        >
          {busy ? "Seslendiriliyor…" : "Tüm sayfalarda TTS demosu"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pages.length === 0}
          onClick={() => fileRef.current?.click()}
        >
          Toplu ses yükle
        </Button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          multiple
          accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
          aria-label="Toplu ses dosyaları"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            onBulk(files);
          }}
        />
      </div>
      <p className="text-xs text-slate-500">
        Toplu yüklemede dosya adı, sayfa görselinin adıyla eşleşir. page-1.png için page-1.mp3.
      </p>
      {message ? <output className="block text-sm text-slate-700">{message}</output> : null}
      {pages.length === 0 ? (
        <p className="text-sm text-slate-500">
          Henüz sayfa yok. Ses için önce adım 2'de sayfa ekleyin.
        </p>
      ) : (
        <ol className="space-y-3">
          {pages.map((page, index) => {
            const audio = page.audio;
            const url = audioUrls[page.id];
            return (
              <li key={page.id} className="space-y-3 rounded-md border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-medium">
                    {index + 1}. {page.name}
                  </p>
                  {audio ? <Badge tone={audioTone(audio)}>{audioStatus(audio)}</Badge> : null}
                </div>
                <p className="line-clamp-2 text-xs text-slate-500">
                  {page.text.trim() || "Sayfa metni yok."}
                </p>
                <div className="grid gap-3 lg:grid-cols-2">
                  <SignedDropzone
                    compact
                    label={audio?.source === "upload" ? audio.fileName : "MP3 / M4A yükle"}
                    hint="Yerel ses önizlemesi. Dosya tarayıcıda kalır."
                    accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
                    onSigned={(ticket, file) => onUpload(page, ticket, file)}
                  />
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy || !page.text.trim()}
                      onClick={() => void narratePage(page)}
                    >
                      TTS ile üret
                    </Button>
                    {audio ? (
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500">
                          Dalga formu yer tutucusu · {audio.durationLabel}
                          {audio.source === "tts" ? " · TTS" : ""}
                        </p>
                        <div className="flex h-10 items-end gap-0.5" aria-hidden>
                          {WAVE_BARS.map((bar) => (
                            <span
                              key={bar.id}
                              className="w-1.5 rounded-sm bg-brand-accent/80"
                              style={{ height: `${bar.height}%` }}
                            />
                          ))}
                        </div>
                        {url ? (
                          <audio
                            controls
                            preload="metadata"
                            src={url}
                            className="h-10 w-full"
                            aria-label={`${index + 1}. sayfa ses önizlemesi`}
                          >
                            <track
                              kind="captions"
                              srcLang="tr"
                              label="Türkçe"
                              src={CAPTION_TRACK}
                              default
                            />
                          </audio>
                        ) : (
                          <p className="text-xs text-slate-500">
                            Önizleme bu oturumda yok. Dosyayı yeniden yükleyin veya TTS ile üretin.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">Bu sayfada henüz ses yok.</p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
