"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type AdminStoreItem,
  StoreRequestError,
  type StoreService,
  avatarAssets,
  createApiStore,
  createMockStore,
  findAvatarAsset,
  parseStoreItemWrite,
  readStoreResponse,
  storeErrorMessage,
} from "@/lib/store-items";
import { AuthUser, LoginRequest, SessionResponse } from "@linooks/contracts";
import { Modal } from "@linooks/ui/components";
import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from "react";

const useApi = process.env.NEXT_PUBLIC_USE_MOCKS === "false";
const selectClass = "admin-input w-full text-sm";

export function StoreItemsView() {
  const [service, setService] = useState<StoreService | null>(null);
  const [rows, setRows] = useState<AdminStoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [apiUser, setApiUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [pricing, setPricing] = useState("all");
  const [editing, setEditing] = useState<AdminStoreItem | "new" | null>(null);
  const [archiving, setArchiving] = useState<AdminStoreItem | null>(null);
  const alive = useRef(true);
  const fields = useId();
  const fail = useCallback((caught: unknown) => {
    setError(storeErrorMessage(caught));
    if (
      caught instanceof StoreRequestError &&
      (caught.code === "UNAUTHENTICATED" || caught.code === "FORBIDDEN")
    ) {
      setApiUser(null);
      setRows([]);
      setEditing(null);
      setArchiving(null);
      setNotice("");
    }
  }, []);
  const refresh = useCallback(
    async (source: StoreService | null) => {
      if (!source) return;
      setLoading(true);
      setError("");
      try {
        const items = await source.list();
        if (alive.current) setRows(items);
      } catch (caught) {
        if (alive.current) fail(caught);
      } finally {
        if (alive.current) setLoading(false);
      }
    },
    [fail],
  );
  useEffect(() => {
    alive.current = true;
    let storage: Storage | undefined;
    try {
      storage = localStorage;
    } catch {
      /* In-memory demo still works. */
    }
    const next = useApi ? createApiStore() : createMockStore(storage);
    setService(next);
    async function start() {
      if (useApi) {
        try {
          const response = await fetch("/api/store-session", {
            credentials: "same-origin",
            cache: "no-store",
          });
          const session = SessionResponse.parse(await readStoreResponse(response));
          if (!alive.current) return;
          setApiUser(session.user);
        } catch (caught) {
          if (alive.current) {
            if (caught instanceof StoreRequestError && caught.code === "UNAUTHENTICATED")
              setError("");
            else fail(caught);
            setLoading(false);
          }
          return;
        }
      }
      await refresh(next);
    }
    void start();
    return () => {
      alive.current = false;
    };
  }, [fail, refresh]);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const input = LoginRequest.safeParse({
        username: String(data.get("username") ?? ""),
        password: String(data.get("password") ?? ""),
      });
      if (!input.success) throw new StoreRequestError("VALIDATION_ERROR", 400);
      let response: Response;
      try {
        response = await fetch("/api/store-session", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input.data),
        });
      } catch {
        throw new StoreRequestError("OFFLINE");
      }
      const user = AuthUser.parse(await readStoreResponse(response));
      if (user.role !== "admin") throw new StoreRequestError("FORBIDDEN", 403);
      setApiUser(user);
      setNotice("API yönetici oturumu açıldı.");
      await refresh(service);
    } catch (caught) {
      fail(caught);
    } finally {
      form.reset();
      setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true);
    setError("");
    try {
      await fetch("/api/store-session", { method: "DELETE", credentials: "same-origin" }).then(
        readStoreResponse,
      );
      setApiUser(null);
      setRows([]);
      setNotice("API oturumu kapatıldı.");
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  }
  const filtered = rows.filter(
    (row) =>
      (status === "all" || row.status === status) &&
      (pricing === "all" || (pricing === "free" ? row.item.price === 0 : row.item.price > 0)) &&
      `${row.item.name} ${row.imageKey}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  const disabled = loading || busy || !service || (useApi && !apiUser);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Mağaza"
        description="3 ücretsiz ve 13 ücretli özgün avatar. Ad, coin fiyatı, tür ve yayın durumunu yönetin."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={disabled} onClick={() => void refresh(service)}>
              Yenile
            </Button>
            <Button
              disabled={disabled}
              onClick={() => {
                setEditing("new");
                setError("");
                setNotice("");
              }}
            >
              Yeni ürün
            </Button>
          </div>
        }
      />
      <div className="admin-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <Badge tone={useApi ? "info" : "neutral"}>{useApi ? "API modu" : "Yerel demo"}</Badge>
          <p className="mt-2 text-sm text-slate-600">
            {useApi
              ? "Değişiklikler API veritabanına kaydedilir. Görseller kısa ömürlü imzalı URL ile gelir."
              : "Değişiklikler bu tarayıcıda saklanır; API'ye gönderilmez. Coin fiyatları sentetik örnektir."}
          </p>
        </div>
        {useApi && apiUser && (
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">{apiUser.name}</span>
            <Button variant="outline" disabled={busy} onClick={() => void disconnect()}>
              API bağlantısını kapat
            </Button>
          </div>
        )}
      </div>
      {useApi && !apiUser && !loading && (
        <section className="admin-card max-w-2xl p-6" aria-label="API yönetici girişi">
          <h2 className="text-lg font-semibold">API yönetici hesabını bağla</h2>
          <p className="mt-2 text-sm text-slate-600">
            Mevcut panel demosu korunur. Gerçek mağaza işlemleri için API'de admin rolüne sahip bir
            hesap gerekir.
          </p>
          <form
            method="post"
            action="/api/store-session"
            onSubmit={login}
            className="mt-5 grid gap-4 sm:grid-cols-2"
          >
            <label htmlFor={`${fields}-username`} className="space-y-2 text-sm font-medium">
              Kullanıcı adı
              <Input
                id={`${fields}-username`}
                name="username"
                required
                minLength={2}
                maxLength={64}
                autoComplete="username"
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
              />
            </label>
            <Button type="submit" disabled={busy} className="sm:col-span-2">
              {busy ? "Bağlanıyor…" : "API'ye bağlan"}
            </Button>
          </form>
        </section>
      )}
      {error && (
        <p role="alert" className="admin-card border-red-200 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      {notice && <output className="admin-card block p-4 text-sm">{notice}</output>}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="admin-card p-5">
          <p className="text-sm text-slate-600">Toplam ürün</p>
          <p className="mt-2 text-2xl font-bold">{rows.length}</p>
        </div>
        <div className="admin-card p-5">
          <p className="text-sm text-slate-600">Ücretsiz / ücretli</p>
          <p className="mt-2 text-2xl font-bold">
            {rows.filter((row) => row.item.price === 0).length} /{" "}
            {rows.filter((row) => row.item.price > 0).length}
          </p>
        </div>
        <div className="admin-card p-5">
          <p className="text-sm text-slate-600">Aktif</p>
          <p className="mt-2 text-2xl font-bold">
            {rows.filter((row) => row.status === "active").length}
          </p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <label htmlFor={`${fields}-search`} className="space-y-2 text-sm font-medium">
          Ara
          <Input
            id={`${fields}-search`}
            type="search"
            value={query}
            maxLength={120}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ad veya dosya"
          />
        </label>
        <label className="space-y-2 text-sm font-medium">
          Durum
          <select
            className={selectClass}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">Tüm durumlar</option>
            <option value="active">Aktif</option>
            <option value="inactive">Arşiv</option>
          </select>
        </label>
        <label className="space-y-2 text-sm font-medium">
          Ücret
          <select
            className={selectClass}
            value={pricing}
            onChange={(event) => setPricing(event.target.value)}
          >
            <option value="all">Tümü</option>
            <option value="free">Ücretsiz</option>
            <option value="paid">Ücretli</option>
          </select>
        </label>
      </div>
      {loading ? (
        <output className="admin-card block p-8 text-center text-sm">Mağaza yükleniyor…</output>
      ) : (
        <DataTable
          rows={filtered}
          rowKey={(row) => row.item.id}
          empty={
            useApi && !apiUser
              ? "API hesabı bağlandığında mağaza yüklenir."
              : rows.length
                ? "Bu filtrelerle eşleşen ürün yok."
                : "Mağazada ürün yok. Yeni ürün ekleyebilirsiniz."
          }
          columns={[
            {
              key: "image",
              header: "Görsel",
              cell: (row) => (
                <AvatarImage
                  src={
                    useApi ? row.item.imageUrl : (findAvatarAsset(row.imageKey)?.previewUrl ?? "")
                  }
                />
              ),
            },
            {
              key: "name",
              header: "Ad",
              cell: (row) => <span className="font-medium">{row.item.name}</span>,
            },
            {
              key: "kind",
              header: "Tür",
              cell: (row) => <Badge tone="info">{row.item.kind}</Badge>,
            },
            {
              key: "price",
              header: "Coin",
              cell: (row) =>
                row.item.price === 0 ? <Badge tone="good">Ücretsiz</Badge> : row.item.price,
            },
            {
              key: "status",
              header: "Durum",
              cell: (row) => (
                <Badge tone={row.status === "active" ? "good" : "neutral"}>
                  {row.status === "active" ? "Aktif" : "Arşiv"}
                </Badge>
              ),
            },
            {
              key: "file",
              header: "Dosya",
              cell: (row) => <span className="text-xs">{row.imageKey}</span>,
            },
            {
              key: "actions",
              header: "İşlem",
              cell: (row) => (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => {
                      setEditing(row);
                      setError("");
                    }}
                  >
                    Düzenle
                  </Button>
                  {row.status === "active" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={disabled}
                      onClick={() => {
                        setArchiving(row);
                        setError("");
                      }}
                    >
                      Arşivle
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
      <Modal
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(null);
        }}
        title={editing === "new" ? "Yeni mağaza ürünü" : "Ürünü düzenle"}
        closeLabel="Kapat"
      >
        <StoreItemForm
          key={editing === "new" ? "new" : (editing?.item.id ?? "closed")}
          row={editing && editing !== "new" ? editing : undefined}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSave={async (input) => {
            if (!service) return;
            setBusy(true);
            setError("");
            try {
              const row = await service.save(
                input,
                editing && editing !== "new" ? editing.item.id : undefined,
              );
              setRows((previous) =>
                [...previous.filter((item) => item.item.id !== row.item.id), row].sort(
                  (a, b) => a.item.id - b.item.id,
                ),
              );
              setEditing(null);
              setNotice(
                useApi ? "Ürün API'ye kaydedildi." : "Ürün yerel demo kataloğuna kaydedildi.",
              );
            } catch (caught) {
              fail(caught);
              throw caught;
            } finally {
              setBusy(false);
            }
          }}
        />
      </Modal>
      <Modal
        open={archiving !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setArchiving(null);
        }}
        title="Ürün arşivlensin mi?"
        closeLabel="Kapat"
      >
        <p className="text-sm">
          «{archiving?.item.name}» pasif duruma alınır. Satın alma geçmişi korunur; kayıt silinmez.
          Düzenle ile tekrar aktifleştirilebilir.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" disabled={busy} onClick={() => setArchiving(null)}>
            Vazgeç
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              if (!service || !archiving) return;
              setBusy(true);
              setError("");
              try {
                await service.archive(archiving.item.id);
                setRows((previous) =>
                  previous.map((row) =>
                    row.item.id === archiving.item.id ? { ...row, status: "inactive" } : row,
                  ),
                );
                setArchiving(null);
                setNotice("Ürün arşivlendi.");
              } catch (caught) {
                fail(caught);
                setArchiving(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Arşivleniyor…" : "Arşivle"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function AvatarImage({ src }: { src: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  return failed ? (
    <span className="inline-flex h-12 w-12 items-center text-xs text-slate-600">Görsel yok</span>
  ) : (
    <img
      src={src}
      alt=""
      width={48}
      height={48}
      className="h-12 w-12 rounded-full object-cover"
      onError={() => setFailedSrc(src)}
    />
  );
}
function StoreItemForm({
  row,
  busy,
  onSave,
  onCancel,
}: {
  row?: AdminStoreItem;
  busy: boolean;
  onSave: (input: unknown) => Promise<void>;
  onCancel: () => void;
}) {
  const fields = useId();
  const [name, setName] = useState(row?.item.name ?? "");
  const [price, setPrice] = useState(String(row?.item.price ?? 0));
  const [imageKey, setImageKey] = useState(row?.imageKey ?? avatarAssets[0].imageKey);
  const [status, setStatus] = useState(row?.status ?? "active");
  const [error, setError] = useState("");
  const asset = findAvatarAsset(imageKey);
  return (
    <form
      className="space-y-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        try {
          if (!/^\d+$/.test(price)) throw new StoreRequestError("VALIDATION_ERROR", 400);
          await onSave(
            parseStoreItemWrite({ name, kind: "avatar", price: Number(price), imageKey, status }),
          );
        } catch (caught) {
          setError(storeErrorMessage(caught));
        }
      }}
    >
      <label htmlFor={`${fields}-name`} className="block space-y-2 text-sm font-medium">
        Ad
        <Input
          id={`${fields}-name`}
          value={name}
          required
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          Tür
          <select className={selectClass} defaultValue="avatar" disabled={busy}>
            <option value="avatar">Avatar</option>
            <option value="wallpaper" disabled>
              Duvar kâğıdı — henüz desteklenmiyor
            </option>
            <option value="character" disabled>
              Karakter — henüz desteklenmiyor
            </option>
          </select>
        </label>
        <label htmlFor={`${fields}-price`} className="space-y-2 text-sm font-medium">
          Coin fiyatı
          <Input
            id={`${fields}-price`}
            type="number"
            min={0}
            step={1}
            value={price}
            required
            onChange={(event) => setPrice(event.target.value)}
            disabled={busy}
          />
        </label>
      </div>
      <label className="block space-y-2 text-sm font-medium">
        Özgün avatar
        <select
          className={selectClass}
          value={imageKey}
          onChange={(event) => setImageKey(event.target.value)}
          disabled={busy}
        >
          {avatarAssets.map((item) => (
            <option key={item.imageKey} value={item.imageKey}>
              {item.set === "free" ? "Ücretsiz set" : "Ücretli set"} · {item.file}
            </option>
          ))}
        </select>
      </label>
      {asset && (
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-4">
          <AvatarImage src={asset.previewUrl} />
          <p className="text-xs text-slate-600">
            Yerel varlık önizlemesi. API kaydından sonra kısa ömürlü imzalı URL kullanılır.
          </p>
        </div>
      )}
      <label className="block space-y-2 text-sm font-medium">
        Durum
        <select
          className={selectClass}
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
          disabled={busy}
        >
          <option value="active">Aktif</option>
          <option value="inactive">Arşiv</option>
        </select>
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onCancel}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}
