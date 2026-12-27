# Changelog — TradePulse

All notable changes to **TradePulse (Trading Journal by DevServices)** are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions follow [Semantic Versioning](docs/VERSIONING.md).

## [Unreleased]

### Planned
- Connect the shared Supabase database (schema + queries already in `database/`)
  so web, Windows and Android sync trades, reviews and settings.
- Login screen (same account on all three apps).
- Release-signed APK with Dawood's keystore (Play Store ready).

## [1.0.1] — 2026-12-28

The identity release: one name, one icon, everywhere.

### Added
- **Name: TradePulse** — *Trading Journal by DevServices* — applied consistently to the
  landing website, web app/PWA (title, sidebar, manifest `name`/`short_name`), Windows
  app (`productName`, window title, installer artifact names), Android APK
  (Capacitor `appName`), README, docs and GitHub Actions workflows.
  The repository keeps the name `trading-journal` so existing URLs keep working.
- **One icon everywhere:** new dark-navy rounded-square icon (blue gradient, candlesticks,
  white pulse line) generated in every size — `assets/icon.png` (1024), 512, 192, 180
  (Apple touch), 32, 16, multi-size `assets/icon.ico` (Windows), `assets/favicon.ico`,
  and a maskable PWA icon with safe-zone padding (`assets/icon-maskable-512.png`).
- **Social/repo banner** `assets/banner.png` (1280×640) wired into Open Graph / Twitter
  cards on the landing site and app, and shown at the top of the README.
- README preview panels (`assets/preview-dashboard.png`, `assets/preview-calculator.png`).
- **About TradePulse** card in Settings (icon, version, tagline).
- This `CHANGELOG.md` and `docs/VERSIONING.md` (semver rules + release process).
- Beautiful README: banner, badges, feature table, **how-to-use guide for every feature**
  (journal flow, all five calculator tabs with worked examples, analytics, daily review,
  stopwatch, backup/import/export, shortcuts, PWA/desktop/APK install), architecture,
  database plan, version history and roadmap.

### Changed
- Version bumped to **1.0.1** in `package.json`, app sidebar, Settings About card,
  landing footer and README badge.
- Backup export filename is now `tradepulse-backup-<date>.json`.
- Service-worker cache renamed to `tradepulse-v1.0.1` (old caches are cleared on activate).
- Sidebar brand mark is now the real TradePulse icon instead of a letter tile.

### Notes
- Local-storage keys intentionally keep their v1.0.0 names, so existing journal data
  carries over untouched — no migration, no data loss.

## [1.0.0] — 2026-12-28

First polished release. Dawood's two prototypes — the Bloomberg-style Electron journal
and the Tkinter calculator v5.0 — merged into one modern app in the DevServices CTA
theme (dark navy, blue gradient, curves & glow), with bugs fixed and useful features added.

### Added
- **Journal:** symbol, market (Forex / Crypto / Commodities / PSX / Indices / Stocks),
  LONG/SHORT, status, open/close time, entry/exit/SL/TP, lot; auto PnL for known
  instruments with manual override; planned R:R + breakeven win rate live while typing;
  setup/strategy + timeframe tagging; psychology (emotion + 1–5 execution rating);
  explanation, doubts, mistakes, lessons, tags, chart screenshot upload;
  search + market/result/month filters, detail panel, delete with confirmation,
  inline validation.
- **Calculator** (exact prototype formulas/instruments: XAUUSD, EURUSD, GBPUSD, XAGUSD,
  USOIL, DXY): Lot Size (risk presets, margin estimate, “log this setup → journal”),
  P&L, Risk:Reward, Pips, and Growth Tools (compounding projector, drawdown recovery,
  breakeven win rate, expectancy).
- **Analytics:** equity curve, daily PnL bars, win/loss donut, profit factor, expectancy,
  streaks, max drawdown, breakdowns by market/symbol/emotion/setup.
- **Dashboard + Daily Review:** KPIs, session stopwatch with daily total, live clock,
  reflection + tomorrow's goals with past reviews.
- **Data tools:** JSON backup/restore, CSV export/import, sample-data loader,
  settings (starting balance, currency, default risk %, leverage), keyboard shortcuts,
  toasts, empty states.
- **Four surfaces, one codebase:** landing website + web app/PWA (offline service worker,
  installable), Windows desktop app (Electron, NSIS installer + portable), Android APK
  (Capacitor, built in GitHub Actions).
- **Database layer ready to connect:** `database/schema.sql` (Supabase/Postgres with RLS,
  soft delete, `updated_at` triggers), `database/queries.sql` (CRUD, sync pull, stats,
  equity curve, heatmap, streaks, search), `js/sync.js` offline queue + REST adapter,
  plan in `docs/DATABASE.md`.
- **Release automation:** pushing a `v*` tag builds the Windows `.exe` files and the APK
  in GitHub Actions and attaches them to the GitHub Release.
- Unit tests for the calculation engine (`npm test`), verified against the Python prototype.

### Fixed (vs. prototypes)
- Electron security: `contextIsolation: true`, `nodeIntegration: false`, sandbox on,
  minimal preload bridge (prototype had all three insecure settings).
- Atomic data writes on desktop (`journal-data.json` via temp file + rename).
- Calculator tab binding, segment-control crash and scroll guard bugs found by smoke tests.
