# DCT Trade Journal — Database & Sync Plan (one database, three apps)

**Goal:** desktop (Electron/Windows), web (PWA on GitHub Pages) and Android
(Capacitor APK) all share **one database**, so a trade logged on the phone
appears on the desktop.

## What is already prepared (today)

| Piece | File | Status |
|---|---|---|
| Schema (PostgreSQL/Supabase) | `database/schema.sql` | Ready to run |
| Key queries (CRUD, analytics, heatmap, streaks, sync pull) | `database/queries.sql` | Ready |
| Client sync layer | `js/sync.js` | Local queue + Supabase REST adapter, disabled until configured |
| Offline-first local store | `js/store.js` | Working on all three clients today |

Tables: `profiles`, `trades`, `daily_reviews`, `sessions`, `settings`.
Every table has `user_id` (Row Level Security ready), `updated_at`, and
trades/reviews use **soft delete** (`deleted_at`) so deletions sync.

## Tomorrow's setup (30–45 min)

1. **Create a Supabase project** (free tier is plenty). Note the project URL
   and anon key.
2. **Run `database/schema.sql`** in the Supabase SQL editor. This creates the
   tables, indexes, `updated_at` triggers and RLS policies
   (`auth.uid() = user_id` — a user can only ever see their own rows).
3. **Auth:** enable Email (magic link or password) in Supabase Auth. The same
   login works on desktop, web and APK. Add a small login screen that stores
   the session token; `js/sync.js` already accepts the access token.
4. **Configure the client:** fill `SYNC_CONFIG` in `js/sync.js`
   (`url`, `anonKey`, `enabled: true`). The anon key is safe to ship in the
   app because RLS enforces per-user access.
5. **First sync / migration:** on first login, push the existing local trades
   (client-generated UUIDs make this an idempotent upsert — no duplicates if
   run twice), then pull. After that, sync runs on app start, on reconnect,
   and after each save (debounced).

## Sync design

- **Local-first:** every client works fully offline. `store.js` remains the
  source of truth on-device; `sync.js` queues changes in localStorage
  (desktop: same queue inside the app data) and pushes when online.
- **Push:** queued upserts go to Supabase REST (`resolution=merge-duplicates`).
- **Pull:** `updated_at > last_sync` per table (see `queries.sql`).
- **Conflicts:** last-write-wins on `updated_at`, guarded in SQL
  (`where trades.updated_at <= excluded.updated_at`) so a stale device can
  never overwrite a newer edit. Deletes are soft, so they propagate.
- **Screenshots:** data URLs in `trades.screenshot` today; move to Supabase
  Storage bucket `charts/` with signed URLs when volume grows (column already
  holds either form).

## Why Supabase (and the alternative)

Postgres + Auth + RLS + REST in one free project, and `schema.sql` is plain
PostgreSQL — if Dawood later wants his own server, the same schema and queries
run on any Postgres (Neon, Railway, a VPS) with only the REST layer swapped.
