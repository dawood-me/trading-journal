# Changelog — DCT Trade Journal

All notable changes to **DCT Trade Journal by DevServices** are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions follow [Semantic Versioning](docs/VERSIONING.md).

## [Unreleased]

### Planned
- Variant A: Terminal Compact design iteration (KPI strip first, hero retires
  after onboarding) from the v1.3.1 design audit.
- Finance models in build order: sizing stack, expectancy dashboard, drawdown
  governor, Monte Carlo panel, regime tag + macro bias flag, XAUUSD daily bias
  card (driver scorecard via Python data pipeline into Supabase).
- Connect the shared Supabase database (schema + queries already in `database/`)
  so web, Windows and Android sync trades, reviews and settings.
- Login screen (same account on all three apps).
- Release-signed APK with Dawood's keystore (Play Store ready).

## [1.3.1] — 2026-12-29

Session bar structure fix. Manual Start kept — the timer does not auto-start.

### Fixed
- Session bar redesigned compact: a slim pill (status dot, "SESSION", session time, divider, Start/Pause/Resume) instead of the oversized oval with "today 00:00:00" crammed inside after the button; today's total now sits as small muted text under the clock, and the clock block aligns to the pill height
- Top bar spacing/alignment polished; session pill and clock no longer crowd each other — date, label and clock step aside gracefully at narrower widths, and mobile topbar padding is no longer overridden by the material-chrome rules
- While running, elapsed time is saved every 15 seconds, on pause, and when the page hides or closes, without double counting; reopening the app shows today's saved total under the clock, ready to continue with Start
- Running state is unmistakable: the green dot blinks and the session time glows softly while the timer runs (manual Start, as always)

### Added
- Design audit screenshot set in `docs/variants/v1.3.1-audit/` (app + landing,
  desktop + mobile, and the proposed Variant A: Terminal Compact); README
  refreshed with v1.3.1 history, finance-model roadmap and honest status

## [1.3.0] — 2026-12-28

Cycle 10/10 — final polish: accessibility, performance, email correction.

### Changed
- Modal is an alertdialog with initial focus on Cancel and focus restored on close, resize re-render debounced 160ms, stronger focus ring, prefers-contrast and forced-colors support; journal contact email reverted to reach.dawoodtariq@gmail.com everywhere (landing + README, 3 occurrences) and interim changelog/research claims corrected

## [1.2.9] — 2026-12-28

Cycle 9/10 — landing page mature: terminal palette, sharp CTAs, restrained type.

### Changed
- Landing tokens aligned to the cycle-1 steel terminal palette, 10px sharp CTAs, solid hero word, tighter type scale and section rhythm, glow shadows removed; frosted header and Apple spring motion kept

## [1.2.8] — 2026-12-28

Cycle 8/10 — mobile bottom tab bar and toolbar fit.

### Changed
- Frosted bottom tab bar (6 destinations, safe-area aware, 49pt targets, active state synced with sidebar), content/toast padding clears it, journal toolbar wraps cleanly on narrow screens

## [1.2.7] — 2026-12-28

Cycle 7/10 — analytics depth: payoff, recovery factor, underwater, hold time.

### Changed
- performanceRatios() pure function (unit-tested) + four KPI cards on Analytics: payoff ratio, recovery factor, longest underwater stretch, average hold time — nulls shown as em-dash where data cannot support the number

## [1.2.6] — 2026-12-28

Cycle 6/10 — calculator UX: broker lot-step rounding and actual risk.

### Changed
- lotSize() now rounds DOWN to the 0.01 broker step and reports actual risk + actual risk % (unit-tested, never above plan), UI highlights the tradable lot and warns below the 0.01 minimum, journal handoff uses the rounded lot, result card sticks while scrolling

## [1.2.5] — 2026-12-28

Cycle 5/10 — trade form UX: grouped sections, symbol autocomplete, sticky actions.

### Changed
- Form grouped Trade / Execution / Review with section rules, symbol autocomplete from instruments + journaled symbols, decimal keypads on numeric inputs, sticky save bar

## [1.2.4] — 2026-12-28

Cycle 4/10 — dashboard hierarchy: numbers first, compact status hero.

### Changed
- Hero collapses to a compact greeting/status strip once trades exist (full hero only first-run), KPI grid reordered money-first (balance, PnL, win rate, profit factor, then goal/discipline/streak/drawdown) on a strict 4-column desk grid

## [1.2.3] — 2026-12-28

Cycle 3/10 — professional charts: nice ticks, flat steel line, peak marker.

### Changed
- niceTicks() round 1/2/5 axis steps (unit-tested), single 2px steel equity stroke with flat area fill, labelled peak marker, flat green/red bars, palette matched to cycle-1 terminal colors

## [1.2.2] — 2026-12-28

Cycle 2/10 — table density and numeric precision.

### Changed
- Right-aligned tabular numeric columns, denser 8px rows with zebra hairlines, rectangular desk tags, smaller symbol marks, and a Result R column in every trades table

## [1.2.1] — 2026-12-28

Cycle 1/10 — mature color and typography, single-source version.

### Changed
- Desaturated steel-blue terminal palette, flatter surfaces, sharper 14/10/7px corners, glow removed, quieter KPI type; APP_VERSION in js/version.js now drives sidebar, Settings About and landing footer, with a test pinning it to package.json and the service-worker cache

## [1.2.0] — 2026-12-28

Perfection pass (research round 2 + comparison + testing loop).

### Added
- **Tilt meter** on the dashboard: 0–100 risk state (calm / caution / stop)
  from guardrail usage, today's loss streak and rule violations.
- **Deterministic insights** ("What your data says") on Dashboard + Analytics:
  strongest setup/day, leaking emotion/hour, rule-break cost, recent-form
  trend — minimum samples only, no cloud AI, works offline.
- **First-run checklist**: four-step onboarding card, dismissible, persisted.
- **Data-safety card** in Settings: backup health (never/due/stale/fresh),
  journal size; exporting a backup records the timestamp.
- Variant screenshots for v1.2.0 in `docs/variants/v1.2.0/`.

### Changed / fixed (blunders + AI slop removed)
- Professional grid: 8pt spacing tokens, one 1280px content measure,
  tabular numerals everywhere, sticky table headers, keyboard-focusable
  trade rows (Enter/Space), `aria-current` nav, skip link, live-region toasts.
- Contrast: faint text raised for AA on navy; Apple HIG 44pt touch targets
  on coarse pointers; 16px inputs on touch (no iOS focus zoom);
  safe-area insets (notch/home indicator); reduced-transparency support;
  `viewport-fit=cover` on app + landing.
- Data compatibility preserved: same localStorage key, new `meta` field
  merges safely into old saves; database layer unchanged for the sync connect.
- Version 1.2.0 in package.json, sidebar, Settings About, landing footer,
  README badge/history and service-worker cache. Tests 22 → 25.

## [1.1.0] — 2026-12-28

The rename + depth release: a new name and logo, a research-driven design
overhaul, and the discipline/analytics layer on top of the journal.

### Changed
- **Renamed: TradePulse → DCT Trade Journal** (*by DevServices*) — applied
  consistently to the landing website, web app/PWA (title, sidebar wordmark,
  manifest `name`/`short_name` = `DCT Trade Journal` / `DCT Journal`), Windows
  app (`productName`, window title, `DCT-Trade-Journal-<version>-<arch>`
  installer artifacts), Android APK (Capacitor `appName`, new
  `appId` `com.devservices.dcttradejournal`), package name
  (`dct-trade-journal`), GitHub Actions workflows/artifacts
  (`dct-windows` / `dct-apk`), README, docs and database headers.
  The repository and URLs keep the name `trading-journal`
  (github.com/dawood-me/trading-journal, dawood-me.github.io/trading-journal)
  so existing links keep working.
- **New DCT logo** in every size — `assets/icon.png` (1024), 512, 192, 180
  (Apple touch), 32, 16, multi-size `assets/icon.ico` (Windows),
  `assets/favicon.ico`, maskable PWA icon, social/repo banner and README
  preview panels regenerated with the new identity.
- **Design overhaul (research-driven):** app + landing rebuilt on the
  findings in `docs/DESIGN-RESEARCH.md` — near-black navy layered surfaces,
  hairline borders, one blue accent (green/red reserved for PnL),
  insight-first dashboard, quiet Linear-style sidebar, restrained motion,
  tabular numbers. Same DevServices identity, sharper execution.
- **Apple-feel refinement** (Dawood loves the Apple feel; §14 of
  `docs/DESIGN-RESEARCH.md`): SF-first typography with larger, tighter
  headlines, generous whitespace, frosted-glass header/sidebar/topbar/
  modal/toast materials, continuous corners (20/14/10px radius system),
  soft layered shadows, calm spring motion with press-scale
  micro-interactions, pill CTAs with 44px targets, big calm KPI numbers,
  Apple-style product storytelling on the landing. Refinement only —
  brand, layout and functionality unchanged.
- **Variant screenshots archive:** `docs/variants/` now holds preview
  screenshots for v1.0.0, v1.0.1 and v1.1.0 with an index table, and a
  standing rule that every future variant/version saves its screenshots
  there before release, so variants can be compared side by side.
  v1.1.0 preview panels regenerated to match the Apple-feel pass.
- Backup export filename is now `dct-trade-journal-backup-<date>.json`
  (older backups still restore — the format is unchanged).
- Service-worker cache renamed to `dct-trade-journal-v1.1.0`
  (old caches are cleared on activate).
- Version bumped to **1.1.0** in `package.json`, app sidebar, Settings
  About card, landing footer and README badge.

### Added
- **Risk guardrails** (Settings, `0` = off): daily loss limit, max trades
  per day, max risk % per trade warning and a **monthly goal** with a
  dashboard progress bar. Approaching a limit warns amber; hitting it
  shows a red "stop trading" banner on the dashboard.
- **Pre-trade checklist + discipline score:** five honest ticks per trade
  (playbook setup, stop loss defined, sized by risk, calm mind, trigger
  confirmed); the discipline score counts full-checklist, violation-free
  trades and shows on the dashboard and in Analytics.
- **Calendar heatmap** of daily PnL (dashboard + Analytics).
- **R-multiple distribution** (PnL ÷ planned risk, with average R and
  skipped-trade count), **PnL by day of week** and **PnL by hour**.
- **Playbook analytics** (per setup: trades, win %, net PnL, profit factor,
  expectancy, avg R; small samples flagged) and **tag analytics**
  (worst first — what each habit costs).
- **Period reports:** this week / this month — PnL, trades, win rate,
  best day.
- **MT4/MT5 import:** CSV import now also accepts MT4/MT5 statement CSVs
  (balance/credit rows skipped, times normalised); imported trades stay
  out of the discipline score. DCT Trade Journal's own CSV export still
  imports as before.
- **Screenshot gallery:** every chart screenshot in Analytics, click to
  open the trade.

### Fixed
- **Windows CI `GH_TOKEN` failure:** the build step now runs
  `electron-builder --win --x64 --publish never` (with `GH_TOKEN` provided),
  so electron-builder no longer tries to publish to GitHub itself and fail;
  the release step attaches the `.exe` files explicitly.

### Notes — your data carries over
- The local-storage key intentionally stays `devservices-trading-journal-v1`,
  so existing web/PWA journal data carries over untouched — no migration,
  no data loss.
- On Windows, Electron derives the app-data (`userData`) folder from the
  product name, so `electron/main.cjs` pins `userData` to the previous
  `TradePulse` folder — `journal-data.json` from v1.0.x is read as-is.
- Android: the new Capacitor `appId` installs as a new app alongside the
  old one — export a JSON backup from the old app and restore it in the
  new one, then uninstall the old.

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
