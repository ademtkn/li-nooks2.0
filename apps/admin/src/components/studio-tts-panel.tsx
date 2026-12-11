"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreRequestError, readStoreResponse, storeErrorMessage } from "@/lib/store-items";
import { type StudioApiBook, createStudioTtsApi, ttsStatusLabel } from "@/lib/studio-tts";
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
  const resetApiSession = useCallback(() => {
    setUser(null);
    setTracking(false);
    setBook(null);
    setPages([]);
    setJob(null);
    setConfirmed(false);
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
          setError(storeErrorMessage(caught));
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
        const result = await api.status(id, jobId);
        if (!active) return;
        const next = result.status === "ready" ? await api.pages(id) : null;
        if (!active) return;
        if (next) setPages(next);
        setJob(result);
      } catch (caught) {
        if (active) {
          setError(storeErrorMessage(caught));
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
      setError(storeErrorMessage(caught));
    } finally {
      form.reset();
      setBusy(false);
    }
  }
  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    } catch (caught) {
      setBook(null);
      setPages([]);
      setError(storeErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  const missing = pages.filter((page) => !page.audioUrl).length;
  const pending = job?.status === "queued" || job?.status === "processing";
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
                disabled={busy}
              />
            </label>
            <Button type="submit" variant="outline" disabled={busy}>
              {busy ? "Yükleniyor…" : "API kitabını aç"}
            </Button>
          </form>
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
                        <audio
                          className="mt-3 h-10 w-full"
                          controls
                          preload="none"
                          src={page.audioUrl}
                          aria-label={`API ${book.id}, sayfa ${page.position} ses önizlemesi`}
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
                    setError(storeErrorMessage(caught));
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
                          const next = await api.status(book.id, job.jobId);
                          setJob(next);
                          if (next.status === "ready") setPages(await api.pages(book.id));
                          else setTracking(true);
                        } catch (caught) {
                          setError(storeErrorMessage(caught));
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
