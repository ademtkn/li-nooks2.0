"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreRequestError, readStoreResponse } from "@/lib/store-items";
import {
  type StudioApiBook,
  createStudioTtsApi,
  studioAudioDuration,
  studioTtsErrorMessage,
  ttsStatusLabel,
} from "@/lib/studio-tts";
import {
  AuthUser,
  type BookPage,
  type ExportJob,
  LoginRequest,
  SessionResponse,
} from "@linooks/contracts";
import { type FormEvent, useCallback, useEffect, useId, useMemo, useState } from "react";

export function StudioTtsPanel() {
  const fields = useId();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [bookId, setBookId] = useState("");
  const [book, setBook] = useState<StudioApiBook | null>(null);
  const [pages, setPages] = useState<BookPage[]>([]);
  const [job, setJob] = useState<ExportJob | null>(null);
  const [tracking, setTracking] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [audioFailures, setAudioFailures] = useState<number[]>([]);
  const resetApiSession = useCallback(() => {
    setUser(null);
    setTracking(false);
    setBook(null);
    setPages([]);
    setJob(null);
    setConfirmed(false);
    setAudioFailures([]);
  }, []);
  const api = useMemo(
    () => createStudioTtsApi(fetch, { onAuthenticationRequired: resetApiSession }),
    [resetApiSession],
  );
  useEffect(() => {
    let active = true;
    fetch("/api/store-session", { credentials: "same-origin", cache: "no-store" })
      .then(readStoreResponse)
      .then((value) => {
        if (active) setUser(SessionResponse.parse(value).user);
      })
      .catch((caught) => {
        if (active && (!(caught instanceof StoreRequestError) || caught.code !== "UNAUTHENTICATED"))
          setError(studioTtsErrorMessage(caught));
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const currentBookId = book?.id;
  const currentJobId = job?.jobId;
  const currentJobStatus = job?.status;
  useEffect(() => {
    if (
      !tracking ||
      !currentJobId ||
      !currentBookId ||
      currentJobStatus === "ready" ||
      currentJobStatus === "failed"
    )
      return;
    let active = true;
    let running = false;
    const id = currentBookId;
    const jobId = currentJobId;
    const poll = async () => {
      if (running) return;
      running = true;
      try {
        const next = await api.refresh(id, jobId);
        if (!active) return;
        if (next.pages) {
          setPages(next.pages);
          setAudioFailures([]);
        }
        setJob(next.job);
        setError("");
      } catch (caught) {
        if (active) {
          setError(studioTtsErrorMessage(caught));
          setTracking(false);
        }
      } finally {
        running = false;
      }
    };
    const timer = window.setInterval(() => void poll(), 2000);
    void poll();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [api, currentBookId, currentJobId, currentJobStatus, tracking]);
  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const input = LoginRequest.parse({
        username: String(data.get("username") ?? ""),
        password: String(data.get("password") ?? ""),
      });
      const response = await fetch("/api/store-session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      setUser(AuthUser.parse(await readStoreResponse(response)));
    } catch (caught) {
      setError(studioTtsErrorMessage(caught));
    } finally {
      form.reset();
      setBusy(false);
    }
  }
  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setBusy(true);
    setError("");
    setTracking(false);
    setJob(null);
    setConfirmed(false);
    try {
      const id = Number(bookId);
      const [metadata, nextPages] = await Promise.all([api.book(id), api.pages(id)]);
      setBook(metadata);
      setPages(nextPages);
      setAudioFailures([]);
    } catch (caught) {
      setBook(null);
      setPages([]);
      setError(studioTtsErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  const missing = pages.filter((page) => !page.audioUrl).length;
  const pending = job?.status === "queued" || job?.status === "processing";
  async function refreshAudio() {
    if (!book || busy) return;
    setBusy(true);
    setError("");
    try {
      setPages(await api.pages(book.id));
      setAudioFailures([]);
    } catch (caught) {
      setError(studioTtsErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="admin-card space-y-5 border-blue-200 p-5 sm:p-6"
      aria-labelledby={`${fields}-title`}
    >
      <div>
        <div className="mb-3">
          <Badge tone="info">API · BullMQ · Polly STUB</Badge>
        </div>
        <h2 id={`${fields}-title`} className="text-lg font-semibold">
          API ses işleme kuyruğu
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Bu geliştirme stub'ı yaklaşık 1 saniyelik sentetik test tonu üretir; metni okumaz ve
          gerçek Polly hizmetini çağırmaz. API kitabı, aşağıdaki yerel Book Studio taslağından
          bağımsız seçilir.
        </p>
      </div>
      {checking ? (
        <output className="block text-sm">API oturumu kontrol ediliyor…</output>
      ) : !user ? (
        <form
          method="post"
          action="/api/store-session"
          onSubmit={connect}
          className="grid gap-4 sm:grid-cols-2"
        >
          <label htmlFor={`${fields}-username`} className="space-y-2 text-sm font-medium">
            API yönetici kullanıcı adı
            <Input
              id={`${fields}-username`}
              name="username"
              required
              minLength={2}
              maxLength={64}
              autoComplete="username"
              disabled={busy}
            />
          </label>
          <label htmlFor={`${fields}-password`} className="space-y-2 text-sm font-medium">
            Parola
            <Input
              id={`${fields}-password`}
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="current-password"
              disabled={busy}
            />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Bağlanıyor…" : "API yöneticisini bağla"}
          </Button>
        </form>
      ) : (
        <>
          <p className="text-xs text-slate-600">
            API yöneticisi: <strong>{user.name}</strong>
          </p>
          <form method="post" onSubmit={load} className="flex flex-wrap items-end gap-3">
            <label htmlFor={`${fields}-book`} className="space-y-2 text-sm font-medium">
              Hedef API kitap numarası
              <Input
                id={`${fields}-book`}
                type="number"
                min={1}
                max={2147483647}
                step={1}
                required
                value={bookId}
                onChange={(event) => setBookId(event.target.value)}
                disabled={busy || pending}
              />
            </label>
            <Button type="submit" variant="outline" disabled={busy || pending}>
              {busy ? "Yükleniyor…" : "API kitabını aç"}
            </Button>
          </form>
          {pending && (
            <output className="text-sm text-slate-600">
              İş tamamlanana kadar hedef kitap seçimi kilitli. Durumu yenileyebilir veya otomatik
              takibi durdurabilirsiniz; bu işlemler arka plandaki işi iptal etmez.
            </output>
          )}
          {book && (
            <div className="space-y-5 rounded-xl border border-slate-200 p-5">
              <div>
                <h3 className="text-lg font-semibold">{book.title}</h3>
                <p className="mt-2 text-sm">
                  API #{book.id} · {book.language.toUpperCase()} · {book.status} · {pages.length}{" "}
                  sayfa
                </p>
              </div>
              {pages.length ? (
                <ul className="space-y-3">
                  {pages.map((page) => (
                    <li key={page.position} className="rounded-xl bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm font-semibold">Sayfa {page.position}</p>
                        <Badge tone={page.audioUrl ? "good" : "neutral"}>
                          {page.audioUrl ? "Ses dosyası var" : "Ses eksik"}
                        </Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                        {page.text || "Sayfa metni boş"}
                      </p>
                      {page.audioUrl && (
                        <div>
                          <p className="mt-2 text-xs text-slate-600">
                            {studioAudioDuration(page.audioDurationMs)
                              ? `API süresi: ${studioAudioDuration(page.audioDurationMs)}`
                              : "Süre, ses dosyasının metadatasından okunur."}
                          </p>
                          <audio
                            className="mt-3 h-10 w-full"
                            controls
                            preload="metadata"
                            src={page.audioUrl}
                            aria-label={`API ${book.id}, sayfa ${page.position} ses önizlemesi`}
                            onError={() =>
                              setAudioFailures((values) =>
                                values.includes(page.position)
                                  ? values
                                  : [...values, page.position],
                              )
                            }
                          >
                            <track
                              kind="captions"
                              srcLang={book.language}
                              label={
                                page.audioUrl.includes("/tts-stub-")
                                  ? "Test tonu; konuşma içermez"
                                  : "Ses transkripti eklenmedi"
                              }
                              src={
                                page.audioUrl.includes("/tts-stub-")
                                  ? "data:text/vtt;charset=utf-8,WEBVTT%0A%0A00:00.000%20-->%2000:01.100%0ASentetik%20test%20tonu%20(konusma%20yok)."
                                  : "data:text/vtt;charset=utf-8,WEBVTT"
                              }
                            />
                          </audio>
                          {audioFailures.includes(page.position) && (
                            <div className="mt-2 space-y-2">
                              <p role="alert" className="text-sm text-red-800">
                                Ses yüklenemedi. İmzalı bağlantıyı yenileyip tekrar deneyin.
                              </p>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={() => void refreshAudio()}
                              >
                                Ses bağlantılarını yenile
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600">
                  Bu API kitabında sayfa yok. TTS için önce sayfa ve metin yüklenmelidir.
                </p>
              )}
              <p className="text-sm text-slate-600">
                Mevcut ses dosyaları korunur. Yalnızca ses eksik {missing} sayfaya test tonu
                eklenir. Bu işlem üretim ortamında ve stub bayrağı kapalıyken çalışmaz.
              </p>
              <label className="flex min-h-12 items-start gap-3 text-sm leading-6">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  disabled={busy || pending}
                />
                API kitabına konuşma içermeyen test tonu yazılacağını anladım.
              </label>
              <Button
                disabled={
                  busy ||
                  pending ||
                  !confirmed ||
                  !pages.length ||
                  !missing ||
                  pages.some((page) => !page.text?.trim()) ||
                  book.status !== "draft"
                }
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    const next = await api.enqueue(book.id, book.language);
                    setJob(next);
                    setTracking(true);
                  } catch (caught) {
                    setError(studioTtsErrorMessage(caught));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Sıraya alınıyor…" : "Polly STUB işini sıraya al"}
              </Button>
              {job && (
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <output className="block">
                    <Badge
                      tone={
                        job.status === "ready" ? "good" : job.status === "failed" ? "bad" : "warn"
                      }
                    >
                      {ttsStatusLabel[job.status]}
                    </Badge>
                  </output>
                  <p className="break-all text-xs text-slate-600">İş: {job.jobId}</p>
                  {pending && (
                    <output className="text-sm text-slate-600">
                      {job.status === "queued"
                        ? "API işi kuyrukta bekliyor."
                        : "API sayfaları işliyor; sonuç sunucudan doğrulanıyor."}{" "}
                      {tracking
                        ? "Durum otomatik izleniyor."
                        : "Otomatik takip durdu; güncel sonucu Durumu yenile ile kontrol edin."}
                    </output>
                  )}
                  {job.status === "failed" && (
                    <p className="text-sm text-red-800">
                      İş tamamlanamadı. Kitap durumu, metinler veya servis bağlantısını kontrol edip
                      yeni bir iş başlatın.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError("");
                        try {
                          const next = await api.refresh(book.id, job.jobId);
                          if (next.pages) {
                            setPages(next.pages);
                            setAudioFailures([]);
                          }
                          setJob(next.job);
                          setTracking(
                            next.job.status === "queued" || next.job.status === "processing",
                          );
                          setError("");
                        } catch (caught) {
                          setError(studioTtsErrorMessage(caught));
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Durumu yenile
                    </Button>
                    {pending && tracking && (
                      <Button size="sm" variant="ghost" onClick={() => setTracking(false)}>
                        Otomatik takibi durdur
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
