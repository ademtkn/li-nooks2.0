# @linooks/ui — Tasarım sistemi v2 (Sahip: Codex)

Marka token'ları, maskot kaydı ve erişilebilir React bileşenleri. `apps/web` ve `apps/admin` kullanır.
Claude Code'un Hafta 1 çıktıları web ile birlikte Codex'e devredildi
(`docs/04-GOREV-DAGILIMI.md`). Hafta 2'de giriş/Free önizlemesi, çocuk kütüphanesi, kitap ayrıntısı,
okuyucu ve yetişkin panelleri bu ortak bileşenlerle genişletilir. Uygulama iş akışları `apps/web`
içinde, tekrar kullanılabilen marka öğeleri bu pakette kalır.

| İçe aktarma | İçerik |
|---|---|
| `@linooks/ui` | `brand`, `site`, `spacing`, `radius`, `typography`, `motion`, `shadows`, `semanticThemes`, `ageGroups`, maskot ve avatar kaydı (saf TS, React yok) |
| `@linooks/ui/components` | `Button`, `Card*`, `Badge`, `Input`, `Select`, `Modal`, `Tabs`, `DataTable`, `Mascot`, `EmptyState`, `StatCard`, `Progress`, `ThemeToggle`, `cn` |
| `@linooks/ui/tailwind-preset` | `linooksPreset` (tokens.ts → Tailwind v3) |
| `@linooks/ui/styles.css` | `lk-*` marka sınıfları (preset ile birlikte kullanın) |

## Kurulum (Next.js)

```ts
// next.config.ts
transpilePackages: ["@linooks/ui"]

// tailwind.config.ts
presets: [linooksPreset],
content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"]

// kök layout — sıra önemli
import "@linooks/ui/styles.css";
import "./globals.css";
```

## Görsel dil ve temalar

Marka kaynağı [canlı Li-Nooks](https://li-nooks.com/) ve sayfanın
[özgün CSS paletidir](https://li-nooks.com/_next/static/css/3d53eb15a98873af.css).
Gece göğü `#16257D / #24339A / #4140B8`, navy `#174D73`, gök mavisi `#3DA4DC`,
altın `#FFC83D`, yumuşak altın `#FFF6DB` ve açık mavi zemin `#F1F8FD` aynen korunur.

Varsayılan koyu temada zemin `#16257D`, yüzey `#174D73`, yükseltilmiş yüzey `#1B5A86`,
metin beyaz, yardımcı metin `#DBE7EE` ve ana eylem altındır; eylem metni `#0F3A57` olur.
Açık temada zemin `#F1F8FD`, yüzey beyaz, metin ve ana eylem `#174D73`, eylem metni beyazdır.
Özgün gök mavisi beyaz küçük yazıyla kullanılmaz: `sky` düğmesi `#16257D` yazı taşır.
Yetişkin ekranlarında sakin yüzeyler; çocuk ekranlarında altın vurgu, maskot ve en az
48 px hedefler kullanın.

`site.green` ve `site.orange` özgün dekoratif durum renkleridir; küçük yazılar için tek
başına kullanılmaz. Semantik durum metinleri koyuda açık mavi/altın, açıkta navy olur.
Rozetler özgün yeşil/turuncu/mavi tonlarını yumuşak zeminde taşır ve durumun anlamını
ikon ile etiket belirtir. Metin/eylem çiftleri en az 4.5:1, form sınırları ve odak en az
3:1 kontrast sağlar. Form sınırı koyuda `#3DA4DC`, açıkta `#174D73` olur.

Yeni ekranlar semantik değişkenleri kullanır. Değerler HEX'tir; alpha suffix eklemeyin.
Saydam karışım gerekiyorsa CSS `color-mix(...)` kullanın.

| Amaç | CSS değişkeni / Tailwind |
|---|---|
| Sayfa / yüzey | `--lk-bg`, `--lk-surface`, `--lk-surface-raised`, `--lk-surface-muted` / `bg-ui-bg`, `bg-ui-surface` |
| Metin / yardımcı metin | `--lk-text`, `--lk-muted` / `text-ui-text`, `text-ui-muted` |
| Dekoratif sınır / form sınırı | `--lk-border`, `--lk-control-border` |
| Ana eylem | `--lk-accent`, `--lk-accent-hover`, `--lk-on-accent` |
| Sıcak vurgu | `--lk-highlight`, `--lk-on-highlight` |
| Durum / odak | `--lk-success`, `--lk-warning`, `--lk-danger`, `--lk-info`, `--lk-focus` |

`data-theme="light"` / `data-theme="dark"` herhangi bir kökte veya alt ağaçta çalışır.
Eski `.ln-light` ve yeni `.lk-light` sabit açık yüzey kısayollarıdır; tema değişmesini
istediğiniz yetişkin kabuğuna bunları koymayın. `.lk-page` / `.lk-app` sayfa zeminini,
`.lk-surface` yüzeyi ve metni semantik temadan alır. Çocuk alt ağacı `data-theme="dark"`
ile sıcak koyu görünümde tutulabilir.

```tsx
import { ThemeToggle } from "@linooks/ui/components";

<ThemeToggle lightLabel={t("appearance.light")} darkLabel={t("appearance.dark")} />
```

Tema bileşeni yalnız `linooks:theme` anahtarında `light|dark` tercihini saklar; oturum,
token, PIN veya çocuk verisi yazmaz. Kaydedilen tercih yoksa koyu tema kullanılır.
Depolama kapalı olduğunda düğme mevcut sayfada çalışır. Uygulama metinlerinin çevirisi
tüketen uygulamanın sorumluluğundadır; bileşen kiti çevrilmemiş buton metni eklemez.

`spacing` 8 px düzeni ve geriye uyumlu 4 px yarım adımı; `typography` 12–72 px ölçeği;
`motion` 120/180/240 ms sürelerini sunar. Sürekli gökyüzü animasyonu, kabartmalı düğme ve
ahşap raf kaldırıldı. Eski sınıf adları ve `brand/site` anahtarları korunur;
`--lk-navy` açık yüzeylerde kullanılan sabit koyu renktir, semantik metin değildir.
`prefers-reduced-motion` geçişleri kapatır.

## Bileşen arayüzleri

| Bileşen | Temel props |
|---|---|
| `Button` | Native button props; `variant`: eski `navy/gold/sky/white` veya `primary/secondary/outline/ghost/danger`; `size`: `sm/md/lg/icon`; `asChild`, `loading` |
| `Card`, `CardHeader/Title/Content/Footer` | Mevcut native props; `Card.variant`: `default/muted`, `CardTitle.as`: `h1/h2/h3` |
| `Badge` | `tone`: `neutral/success/warning/danger/info`; `icon?`, children; durum renkleri yazı ve işaretle desteklenir |
| `Input` / `Select` | Zorunlu `label`; `hint?`, `error?`, `fieldClassName?` ve native props; `Select.options?: {value,label,disabled?}[]` veya option children |
| `Modal` | `open`, `onOpenChange`, `title`, `closeLabel`, children; `description?`, `footer?` |
| `Tabs` | `label`, `items: {value,label,content,disabled?}[]`; `value?`, `defaultValue?`, `onValueChange?`, `orientation?` |
| `DataTable<Row>` | `caption`, `columns: {key,header,cell(row),align?,rowHeader?}[]`, `rows`, `rowKey(row)`, `emptyLabel` |
| `EmptyState` | `title`, `description?`, `action?`, `mascotPose?` veya `icon?`; maskotu gizlemek için `mascotPose={null}` |
| `StatCard` | `label`, `value`, `detail?`, `icon?` |
| `Progress` | `label`, `value`, `max?` (100), `color?: accent/highlight`, `showValue?`; native progress props |

```tsx
import { Button, Input, Modal, Progress, Select } from "@linooks/ui/components";

<Input label={t("book.title")} name="title" required error={titleError} />
<Select label={t("common.language")} name="language" options={languageOptions} />
<Progress label={t("reader.progress")} value={3} max={4} />
<Modal
  open={open}
  onOpenChange={setOpen}
  title={t("book.confirmTitle")}
  closeLabel={t("common.close")}
  footer={<Button variant="primary" onClick={save}>{t("common.save")}</Button>}
>
  {t("book.confirmDescription")}
</Modal>
```

`Input`/`Select` label, hint ve hatayı native kontrol kimliğiyle bağlar. `Modal` native
`dialog.showModal()` kullanır: Escape ve arka plan tıklaması kapatma isteği gönderir,
odak modal içinde kalır ve kapanınca açan öğeye döner. Başlangıç odağı başlıktadır;
`autoFocus` alanı varsa native dialog onu kullanır. `Tabs` ok/Home/End ile etkin sekmeyi
değiştirir ve kapalı sekmeleri atlar. `DataTable` caption, thead/tbody ve scope'lu gerçek
tablodur; satır eylemlerini hücre içinde açık düğme/bağlantı olarak verin. `Progress`
geçersiz değerleri güvenli aralığa sınırlar ve native label sunar.

SSR ile `Card`, `Badge`, `DataTable`, `StatCard`, `EmptyState`, `Mascot` doğrudan kullanılabilir.
Hook kullanan form/modal/sekme/tema bileşenleri kendi client sınırını taşır. `asChild`
düğmeler mevcut Radix olay/ref birleştirmesini korur; paketler arası React tip ağacı
uyumu yalnız bu slot sınırında ele alınır.

## Maskot

```tsx
<Mascot pose="books" width={224} />            // <img>
<Mascot as={Image} pose="wave" width={480} />  // next/image
```

PNG'ler tüketen uygulamanın `public/home/mascot/` klasöründe olmalıdır; değilse `baseUrl` verin.
`celebrate/read/sleep/sad/search` pozları henüz çizilmedi, en yakın mevcut poza düşer.
`freeAvatarFiles` ve `paidAvatarFiles` kaynak dosya adlarını listeler; kayıtların bulunması,
tüketen uygulamada avatar seçimi veya Premium erişiminin uygulanmış olduğu anlamına gelmez.

## Kurulum ve doğrulama

Standart monorepo kurulumu `pnpm install && pnpm contracts:build` ile yapılır.
Paketin tip kontrolü: `pnpm --filter @linooks/ui typecheck`.
Web akışlarının ve çevirilerin testleri `pnpm --filter @linooks/web test` ile çalışır.
Web'in `.tooling/` klasörü yalnızca geçici yerel QA araçları içindir; bu paketin kurulumuna veya
çalışma zamanına dahil değildir.

UI semantik SSR kontrolleri, web'in mevcut React DOM/tsx geliştirme ortamını kullanır;
UI çalışma zamanına veya ortak lockfile'a yeni test bağımlılığı eklemez:

```sh
pnpm --filter @linooks/web exec tsx --tsconfig ../../packages/ui/tsconfig.json --test ../../packages/ui/test/ssr.test.tsx
```

Bu kontroller label/hata ilişkileri, native tablo/progress, sekme ilişkileri, dialog adları,
düğme uyumu ve istatistik semantiğini doğrular. Gerçek Escape/odak/ok tuşu/tema davranışı
web'deki noindex `/design-system` referans ekranında tarayıcıyla kontrol edilir.

Devir bulguları [web QA notlarında](../../apps/web/qa/bugs.md), ekran görüntüleri
[web QA kanıtlarında](../../apps/web/qa/screenshots/) tutulur. Paylaşılan `docs/` dosyaları bu
kapsamda değiştirilmez.

Kural: stil değerlerini buradan al; uygulama içinde sihirli renk/kod yazma. Yalnızca ekleme yap,
mevcut dışa aktarımları kırma.
