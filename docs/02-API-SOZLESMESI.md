# 02 — API Sözleşmesi (v0.1 — DONUK)

Tüm uçlar `/api/v1` önekiyle çalışır. Tipler `packages/contracts` içindedir;
bu doküman hangi ucu kimin tükettiğini gösterir.

## Genel kurallar (4 istemcinin de uyması zorunlu)

1. **Kimlik:** `Authorization: Bearer <JWT>`. Roller: `parent | teacher | deputy | admin`.
2. **Çocuk bağlamı:** Veli oturumu + `X-Kid-Id: <kidId>` başlığı (PIN doğrulandıktan sonra).
3. **Hata formatı:** her zaman `ApiError`: `{ error: { code, message, details?, requestId? } }`.
4. **Listeler:** `ListResponse`: `{ data: [], meta: { page, perPage, total, totalPages } }`.
5. **Dil:** `Accept-Language: ky|ru|en` (başlık yoksa kullanıcının `locale` değeri).
6. **Sürüm:** `/api/v1/*`; kırıcı değişiklik yeni sürüm açar.
7. **Quiz güvenliği:** istemciye ASLA `is_correct` gitmez; değerlendirme sunucuda.
8. **Medya:** kitap sayfaları/sesleri imzalı (kısa ömürlü) URL ile döner.

## Uç nokta tablosu

### Kimlik (auth)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| POST | `/auth/login` | herkes | `LoginRequest → LoginResponse` |
| POST | `/auth/register` | herkes | `EmailRegisterRequest → LoginResponse` (yeni hesap = Free plan) |
| POST | `/auth/oauth/{provider}` | herkes | `OAuthLoginRequest → LoginResponse` (provider: google \| apple) |
| GET | `/auth/oauth/{provider}/url` | herkes | `OAuthUrlRequest → OAuthUrlResponse` |
| POST | `/auth/refresh` | herkes | `RefreshRequest → LoginResponse` |
| POST | `/auth/logout` | oturumlu | — |
| GET | `/auth/me` | oturumlu | `SessionResponse` |
| POST | `/auth/kid` | veli | `KidPinRequest` (çocuk PIN doğrula) |
| POST | `/auth/change-password` | oturumlu | `ChangePasswordRequest` |
| POST | `/auth/password-reset-request` | herkes | `PasswordResetRequestRequest` |
| POST | `/auth/password-reset-confirm` | herkes | `PasswordResetConfirmRequest` |

> **Giriş/kayıt seçenekleri (Feri ile aynı):** Google ile devam · Apple ile devam · E-posta ile hesap oluştur.

### Kitaplar ve keşif (books)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/books` | çocuk/veli/öğretmen | `BookListQuery → ListResponse<BookSummary>` |
| GET | `/books/{id}` | çocuk/veli/öğretmen | `BookDetail` |
| GET | `/books/{id}/pages` | çocuk (X-Kid-Id) | `{ pages: BookPage[] }` |
| GET | `/books/{id}/quiz` | çocuk | `QuizQuestionsPayload` |
| GET | `/categories` | herkes | `ListResponse<Category>` |
| GET | `/levels` | herkes | `ListResponse<Level>` |
| GET | `/home` | çocuk (X-Kid-Id) | `HomePayload` |
| GET | `/search?q=` | herkes | `SearchResult` |
| GET | `/videos` | çocuk | `ListResponse<VideoItem>` |
| GET | `/words/{word}` | çocuk | `WordEntry` |

### Okuma ve ilerleme (reading)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| POST | `/logs/open` | veli/çocuk | `OpenLogRequest → { logId }` |
| PATCH | `/logs/{logId}/progress` | çocuk | `ProgressRequest` |
| POST | `/logs/{logId}/complete` | çocuk | `CompleteLogRequest → QuizAttemptResult benzeri ödül` |
| GET | `/kids/{kidId}/logs` | veli | `ListResponse<ReadingLog>` |
| GET | `/kids/{kidId}/stats` | veli | `KidReadingStats` |

### Quiz
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| POST | `/quiz-attempts` | çocuk | `SubmitQuizAttemptRequest → QuizAttemptResult` |
| GET | `/kids/{kidId}/quiz-attempts` | veli | `ListResponse<QuizAttemptSummary>` |
| POST | `/admin/quizzes` | admin/öğretmen | `QuizUpsertRequest` |
| PATCH | `/admin/quizzes/{id}` | admin/öğretmen | `QuizUpsertRequest` |

### Oyunlaştırma (gamification)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/kids/{kidId}/coins` | veli/çocuk | `CoinBalance` |
| GET | `/kids/{kidId}/coin-transactions` | veli | `ListResponse<CoinTransaction>` |
| GET | `/store/items` | çocuk | `ListResponse<StoreItem>` |
| POST | `/store/purchase` | çocuk | `PurchaseRequest → PurchaseResult` |
| GET | `/kids/{kidId}/badges` | çocuk/veli | `ListResponse<BadgeAward>` |
| GET | `/leaderboard?scope=&period=` | çocuk | `Leaderboard` |

### Çocuk ve veli (kids)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/kids` | veli | `ListResponse<KidProfile>` |
| POST | `/kids` | veli | `CreateKidRequest → KidProfile` |
| PATCH | `/kids/{id}` | veli | `UpdateKidRequest` |
| DELETE | `/kids/{id}` | veli | — |
| GET | `/parent/recordings` | veli | `ListResponse<ParentRecording>` |
| POST | `/parent/recordings` | veli | `{ bookId, page } → uploadUrl` (imzalı yükleme) |
| PATCH | `/parent/recordings/{id}/publish` | veli | — |
| DELETE | `/parent/recordings/{id}` | veli | — |
| POST | `/kids/{id}/words` | çocuk | `{ word }` (kelime listeme ekle) |

### Okul, sınıf, öğretmen (schools)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/classes` | öğretmen/kurum | `ListResponse<ClassRoom>` |
| POST | `/classes` | kurum | `CreateClassRequest → ClassRoom` |
| GET | `/classes/{id}/students` | öğretmen | `ListResponse<StudentEnrollment>` |
| POST | `/classes/{id}/students/import` | öğretmen | `ImportStudentsRequest` |
| POST | `/classes/{id}/password-cards` | öğretmen | `PasswordCardsRequest → PasswordCardsResult` |
| POST | `/classes/{id}/join-requests/{reqId}/approve` | öğretmen | — |
| POST | `/classes/{id}/join-requests/{reqId}/reject` | öğretmen | — |
| GET | `/schools/{id}/stats` | kurum | `SchoolStats` |
| GET | `/teachers` | kurum | `ListResponse<TeacherProfile>` |
| POST | `/teachers` | kurum | davet/oluşturma |

### Ödevler (assignments)
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/assignments` | öğretmen/çocuk | `ListResponse<Assignment>` |
| POST | `/assignments` | öğretmen | `CreateAssignmentRequest → Assignment` |
| PATCH | `/assignments/{id}` | öğretmen | kısmi güncelleme |
| GET | `/assignments/{id}/kids` | öğretmen | `ListResponse<AssignmentKidStatus>` |

### Mesajlar ve bildirimler
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/messages` | oturumlu | `ListResponse<Message>` |
| POST | `/messages` | öğretmen/kurum/admin | `SendMessageRequest` |
| PATCH | `/messages/{id}/read` | oturumlu | — |
| GET | `/notifications` | oturumlu | `ListResponse<AppNotification>` |

### Raporlar
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| POST | `/reports` | öğretmen/kurum/admin | `ReportRequest → ReportResult` |
| POST | `/reports/export` | öğretmen/kurum/admin | `ReportRequest → ExportJob` |
| GET | `/reports/exports/{jobId}` | öğretmen/kurum/admin | `ExportJob` |

### Abonelik ve ödeme
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/plans` | herkes | `ListResponse<Plan>` |
| GET | `/subscriptions/upgrade-options` | veli/kurum | `UpgradeOptions` (Free → Premium yükseltme ekranı) |
| GET | `/subscriptions/me` | veli/kurum | `Subscription` |
| POST | `/subscriptions/checkout` | veli/kurum | `CreateSubscriptionRequest → CheckoutSession` |
| POST | `/subscriptions/verify-iap` | veli | `VerifyIapRequest → Subscription` |
| POST | `/subscriptions/redeem` | veli/kurum | `RedeemCodeRequest → Subscription` |
| POST | `/webhooks/payment/{provider}` | sistem | `PaymentWebhookEvent` (imzalı) |

> **Web ödeme sağlayıcısı:** FinansLine (uzlaşma: Bakai Bank). Checkout yönlendirme + webhook
> teyidi modeli; entegrasyon detayları Hafta 7'de sağlayıcı dokümanlarına göre doldurulur.
> **Erteleme:** FinansLine bağlantısı en sona (MVP sonrası) — geliştirme mock ile.
> Mobil taraf: Apple IAP + Google Play Billing (`/subscriptions/verify-iap`).
>
> **Freemium akışı:** Kayıt (e-posta/Google/Apple) → **Free plan**. Yükseltme:
> web'de `/subscriptions/checkout` (FinansLine), mobilde `/subscriptions/verify-iap`
> (Apple/Google). Plan kapıları: premium kitap/avatar erişimi sunucuda kontrol edilir.

### Admin ve sistem
| Yöntem | Uç | Rol | Sözleşme tipleri |
|---|---|---|---|
| GET | `/admin/stats` | admin | `AdminDashboardStats` |
| POST | `/admin/books` | admin | `BookUpsertRequest` |
| PATCH | `/admin/books/{id}` | admin | `BookUpsertRequest` |
| POST | `/admin/books/{id}/pages` | admin | çok parçalı yükleme (multipart) |
| POST | `/admin/books/{id}/pages/tts` | admin | `{ language }` → TTS üretimi (kuyruk) |
| POST | `/admin/books/{id}/publish` | admin | `{ status }` |
| GET | `/admin/books/{id}/revisions` | admin | `ListResponse<BookRevision>` |
| PUT | `/admin/home-sections` | admin | `HomeSectionUpsert` |
| GET | `/admin/app-versions` | herkes (mobil kontrol) | `ListResponse<AppVersion>` |
| PUT | `/admin/app-versions` | admin | `AppVersion` |
| GET | `/admin/coupons` / POST/PATCH | admin | `Coupon` |
| GET | `/admin/coin-settings` / PATCH | admin | `CoinSetting` |
| GET | `/health` | sistem | `{ status: "ok" }` |

## Değişiklik süreci
Şema değişikliği → `packages/contracts` üzerinde PR → lead onayı → `openapi.json` yeniden üret →
duyuru (docs/08-CHANGELOG.md). İstemci kırılmaması için kural: **yalnızca ekleme veya yeni sürüm**.
