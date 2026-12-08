"use client";

import { Button } from "@/components/ui/button";
import type { StudioPage } from "@/lib/book-form";
import { cn } from "@/lib/cn";
import { compareFileName, extractZipImages } from "@/lib/unzip-images";
import { signUpload } from "@/mocks/uploads";
import { GripVertical } from "lucide-react";
import { type DragEvent, useRef, useState } from "react";

type Incoming = { name: string; blob: Blob };

export function StudioPages({
  pages,
  previews,
  onPages,
  onPreview,
  onForget,
}: {
  pages: StudioPage[];
  previews: Record<string, string>;
  onPages: (pages: StudioPage[]) => void;
  onPreview: (id: string, url: string) => void;
  onForget: (id: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const convertRef = useRef<HTMLInputElement>(null);
  const dragId = useRef<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(pages[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [convertNote, setConvertNote] = useState<string | null>(null);
  const selected = pages.find((page) => page.id === selectedId) ?? pages[0] ?? null;

  async function ingest(list: File[]) {
    if (list.length === 0) return;
    setBusy(true);
    setMessage(null);
    try {
      const incoming: Incoming[] = [];
      for (const file of list) {
        const zip = file.name.toLowerCase().endsWith(".zip") || file.type.includes("zip");
        if (zip) {
          const images = await extractZipImages(file);
          if (images.length === 0) {
            setMessage("ZIP içinde görsel yok.");
          }
          incoming.push(...images);
          continue;
        }
        if (file.type.startsWith("image/")) incoming.push({ name: file.name, blob: file });
      }
      incoming.sort((a, b) => compareFileName(a.name, b.name));
      if (incoming.length === 0) {
        setMessage(
          "Görsel bulunamadı. PNG, JPEG, WEBP, GIF veya bu görselleri içeren bir ZIP seçin.",
        );
        return;
      }
      const added: StudioPage[] = incoming.map((item) => {
        const file =
          item.blob instanceof File
            ? item.blob
            : new File([item.blob], item.name, { type: item.blob.type || "image/jpeg" });
        const ticket = signUpload({ name: file.name, type: file.type, size: file.size });
        const id = `${ticket.assetKey}-${Math.random().toString(36).slice(2, 7)}`;
        onPreview(id, URL.createObjectURL(file));
        return {
          id,
          name: file.name,
          text: "",
          assetKey: ticket.assetKey,
          queued: ticket.queued,
          audio: null,
        };
      });
      const next = [...pages, ...added];
      onPages(next);
      const first = added[0];
      if (first) setSelectedId(first.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Dosyalar okunamadı.");
    } finally {
      setBusy(false);
    }
  }

  function reorder(targetId: string) {
    const sourceId = dragId.current;
    if (!sourceId || sourceId === targetId) return;
    const next = pages.slice();
    const from = next.findIndex((page) => page.id === sourceId);
    const to = next.findIndex((page) => page.id === targetId);
    const item = next[from];
    if (!item || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, item);
    onPages(next);
    dragId.current = null;
    setOverId(null);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    const item = pages[index];
    if (!item || target < 0 || target >= pages.length) return;
    const next = pages.slice();
    next.splice(index, 1);
    next.splice(target, 0, item);
    onPages(next);
  }

  function onDropFiles(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    void ingest(files);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-4">
        <label
          className="flex cursor-pointer flex-col items-center gap-1 rounded-card border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-brand-accent"
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDropFiles}
        >
          <span className="text-sm font-medium text-brand-text">
            {busy ? "Dosyalar hazırlanıyor…" : "ZIP veya görselleri bırakın"}
          </span>
          <span className="max-w-md text-xs text-slate-500">
            Görseller dosya adına göre sıralanır ve tarayıcıda kalır. 8 MB üzerindeki dosyalar demo
            kuyruğunda bekler.
          </span>
          <input
            ref={inputRef}
            className="sr-only"
            type="file"
            multiple
            accept="image/*,.zip,application/zip"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void ingest(files);
            }}
          />
        </label>
        {message ? <p className="text-sm text-brand-danger">{message}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
            Sayfa ekle
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pages.length < 2}
            onClick={() => onPages([...pages].sort((a, b) => compareFileName(a.name, b.name)))}
          >
            Ada göre sırala
          </Button>
          <Button type="button" variant="outline" onClick={() => convertRef.current?.click()}>
            EPUB / PDF
          </Button>
          <input
            ref={convertRef}
            className="sr-only"
            type="file"
            accept=".epub,.pdf,application/pdf,application/epub+zip"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              setConvertNote(
                file
                  ? `«${file.name}» işlenmedi. EPUB/PDF dönüşümü sonraki sürümde açılır.`
                  : "EPUB/PDF dönüşümü sonraki sürümde açılır.",
              );
            }}
          />
        </div>
        {convertNote ? <p className="text-sm text-slate-600">{convertNote}</p> : null}
        {pages.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz sayfa yok.</p>
        ) : (
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pages.map((page, index) => {
              const preview = previews[page.id];
              const active = selected?.id === page.id;
              return (
                <li
                  key={page.id}
                  className={cn(
                    "rounded-md border bg-white p-2",
                    active ? "border-brand-accent" : "border-slate-200",
                    overId === page.id && "ring-2 ring-brand-accent/40",
                  )}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setOverId(page.id);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    reorder(page.id);
                  }}
                >
                  <div className="mb-2 flex items-center gap-1">
                    <button
                      type="button"
                      className="cursor-grab rounded p-1 text-slate-500 hover:bg-slate-100"
                      draggable
                      aria-label={`${index + 1}. sayfayı sürükle`}
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", page.id);
                        event.dataTransfer.effectAllowed = "move";
                        dragId.current = page.id;
                      }}
                      onDragEnd={() => {
                        dragId.current = null;
                        setOverId(null);
                      }}
                    >
                      <GripVertical className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium"
                      onClick={() => setSelectedId(page.id)}
                    >
                      {index + 1}. {page.name}
                    </button>
                  </div>
                  <button
                    type="button"
                    className="mb-2 block w-full"
                    onClick={() => setSelectedId(page.id)}
                  >
                    {preview ? (
                      <img
                        src={preview}
                        alt=""
                        className="aspect-[3/4] w-full rounded object-cover"
                      />
                    ) : (
                      <span className="flex aspect-[3/4] items-center justify-center rounded bg-slate-100 text-xs text-slate-500">
                        Önizleme bu oturumda yok
                      </span>
                    )}
                  </button>
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-slate-600">Metin</span>
                    <textarea
                      rows={3}
                      value={page.text}
                      aria-label={`${index + 1}. sayfa metni`}
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm"
                      onChange={(event) =>
                        onPages(
                          pages.map((item) =>
                            item.id === page.id ? { ...item, text: event.target.value } : item,
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      Yukarı
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={index === pages.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      Aşağı
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        onForget(page.id);
                        const next = pages.filter((item) => item.id !== page.id);
                        onPages(next);
                        if (selected?.id === page.id) setSelectedId(next[0]?.id ?? null);
                      }}
                    >
                      Sil
                    </Button>
                  </div>
                  {page.queued ? (
                    <p className="mt-1 text-xs text-slate-500">8 MB üstü, kuyrukta.</p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <aside className="lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 text-center text-xs font-medium text-slate-500">
          Mobilde nasıl görünüyor
        </p>
        <div className="mx-auto w-[240px] rounded-[2rem] border-[10px] border-brand-dark bg-brand-dark shadow-lg">
          <div className="overflow-hidden rounded-[1.25rem] bg-brand-paper">
            <div className="flex justify-center bg-white py-2">
              <div className="h-1.5 w-14 rounded-full bg-brand-dark/20" />
            </div>
            <div className="aspect-[3/4] bg-slate-200">
              {selected && previews[selected.id] ? (
                <img src={previews[selected.id]} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center px-4 text-center text-xs text-slate-500">
                  {selected ? "Bu sayfanın önizlemesi yok" : "Sayfa seçin"}
                </div>
              )}
            </div>
            <p className="min-h-16 whitespace-pre-wrap px-3 py-2 text-sm text-brand-text">
              {selected?.text || "Sayfa metni burada görünür."}
            </p>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">
          {selected
            ? `${pages.findIndex((page) => page.id === selected.id) + 1} / ${pages.length}`
            : "0 sayfa"}
        </p>
      </aside>
    </div>
  );
}
