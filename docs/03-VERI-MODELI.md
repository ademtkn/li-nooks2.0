# 03 — Veri Modeli (v0.1 — DONUK)

PostgreSQL. Sürüm yönetimi: Drizzle migration'ları (`apps/api/drizzle/`).
Tüm tablolarda: `id` (serial veya uuid), `created_at`, `updated_at` (zaman dilimi: UTC).
Eski sistemin hataları tekrarlanmaz: **düz metin şifre yok, string-boolean yok, serbest metin dil yok.**

## Kullanıcı ve roller

| Tablo | Alanlar (öne çıkanlar) |
|---|---|
| `users` | id (uuid), role (`parent|teacher|deputy|admin`), username (unique), email (unique, nullable), password_hash (argon2), locale (`ky|ru|en`), status, last_login_at |
| `teacher_profiles` | user_id FK, school_id FK, name, phone |
| `deputy_profiles` | user_id FK, school_id FK, name |
| `parent_profiles` | user_id FK, full_name |
| `kids` | id, parent_id FK→users, name, avatar_id FK, wallpaper_id FK, birth_year, level_id FK, class_code, pin_hash, coins_balance (int, default 0), status |
| `sessions` / `refresh_tokens` | user_id, token_hash, expires_at, revoked_at |

## Organizasyon

| Tablo | Alanlar |
|---|---|
| `schools` | id, name, country, logo_url, locales (text[]), status, subscription_expires_at |
| `classes` | id, school_id FK, teacher_id FK, name, grade, class_code (unique), language_id FK, status |
| `class_kids` | class_id FK, kid_id FK, joined_at, status (unique: class+kid) |
| `class_join_requests` | id, class_id, kid_id, status (`pending|approved|rejected`), created_at |

## İçerik

| Tablo | Alanlar |
|---|---|
| `languages` | id, code (unique), name |
| `levels` | id, code (L1..L12 unique), title, min_age, max_age |
| `categories` | id, title JSONB (ky/ru/en), icon_url, order |
| `topics` | id, title JSONB |
| `authors` / `publishers` | id, name |
| `books` | id, title, slug, language_id FK, level_id FK, age_rating, author_id FK, publisher_id FK, year, description JSONB, cover_key (S3), read_minutes, page_count, rating, status (`draft|published|archived`), series_id FK, published_at |
| `book_categories` / `book_topics` | book_id, category_id/topic_id (M2M) |
| `series` | id, title, language_id |
| `book_revisions` | id, book_id, version, note, snapshot JSONB, created_at |
| `book_pages` | id, book_id FK, position, image_key (S3), text, audio_key (S3 nullable), audio_duration_ms, highlight_marks JSONB (nullable) |
| `words` | id, word, definition JSONB, image_url, pronunciation_url, level_id |

## Okuma ve öğrenme

| Tablo | Alanlar |
|---|---|
| `reading_logs` | id, kid_id, book_id, mode (`read|listen`), source (`app|web`), pages_read, seconds_spent, started_at, finished_at, completed, class_id (denormalize — rapor hızı) |
| `quizzes` | id, book_id, creator_id, title, points, passing_score |
| `quiz_questions` | id, quiz_id, position, type (`multiple_choice|true_false`), text, image_url |
| `quiz_choices` | id, question_id, text, is_correct (yalnız sunucuda), position |
| `quiz_attempts` | id, quiz_id, kid_id, answers JSONB, score_percent, passed, coins_earned, duration_sec, created_at |
| `assignments` | id, title, book_id, class_id (nullable), assigned_by, quiz_required, due_date |
| `assignment_kids` | assignment_id, kid_id, status, finished_at, quiz_attempt_id |

## Oyunlaştırma

| Tablo | Alanlar |
|---|---|
| `coin_transactions` | id, kid_id, action (`earn|spend`), amount, reason, ref_type, ref_id, created_at (bakiye `kids.coins_balance`'da denormalize; her işlem transaction içinde) |
| `coin_settings` | id, action (unique), amount, description |
| `store_items` | id, kind (`avatar|wallpaper|character`), name, image_key, price, status |
| `kid_items` | kid_id, item_id, equipped, purchased_at |
| `badges` | id, title, description, icon_key, metric, target_value |
| `badge_awards` | kid_id, badge_id, earned_at (unique: kid+badge) |
| `streaks` | kid_id, current_days, last_read_date, best_days |

## İletişim

| Tablo | Alanlar |
|---|---|
| `messages` | id, sender_id, sender_kind, recipient_kind (`kid|kids|class|teachers|school|all`), recipient_ids JSONB, subject, body, read_by JSONB, created_at |
| `notifications` | id, user_id, type, title, body, payload JSONB, read_at, created_at |

## Gelir

| Tablo | Alanlar |
|---|---|
| `plans` | id, name, tier (`individual|class|school`), price (decimal), currency, duration_days, features JSONB, status |
| `subscriptions` | id, subscriber_type (`parent|school`), subscriber_id, plan_id, status, started_at, expires_at, auto_renew, source (`stripe|freedompay|apple_iap|google_play|manual`), seats_used, seats_max |
| `payments` | id, subscription_id, provider, provider_ref, amount, currency, status, raw JSONB, created_at |
| `coupons` | id, code (unique), plan_id, discount_percent, valid_until, max_redemptions, redemptions |
| `freetrials` | id, user_id, plan_id, started_at, expires_at, status |

## Sistem

| Tablo | Alanlar |
|---|---|
| `home_sections` | id, type, title, order, status; `home_section_books` (M2M) |
| `videos` | id, title, thumbnail_key, stream_url, duration_sec, age_rating, status |
| `app_versions` | id, platform (`ios|android`), min_version, latest_version, force_update, message |
| `audit_logs` | id, actor_id, action, entity, entity_id, before/after JSONB, ip, created_at |
| `parent_recordings` | id, parent_id, book_id, kid_id (hedef), status (`draft|ready`), created_at; `recording_pages` (recording_id, position, audio_key, duration_ms) |

## Kritik kurallar

1. Şifreler yalnızca hash (`argon2id`); PIN de hash'li.
2. `quiz_choices.is_correct` asla API'den dışarı çıkmaz (rol bazlı alan gizleme + sözleşme tiplerinde yok).
3. Coin bakiyesi değişimleri DB transaction + satır kilidi ile (çift harcama yok).
4. Çocuk verisi: yalnızca gerekli alanlar; silme = soft-delete + 30 gün sonra kalıcı silme işi (kuyruk).
5. Tüm FK'lar indeksli; büyük tablolarda (reading_logs, coin_transactions) aylık bölümleme (partition) hazırlığı.
