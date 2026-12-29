<div align="center">

<img src="assets/banner.png" width="100%" alt="DCT Trade Journal by DevServices" />

# DCT Trade Journal

### by DevServices · Dawood Tariq

**Plan the trade. Size the position. Log the result. Review the lesson.**

One codebase, four surfaces: a landing **website**, an installable **web app / PWA**,
a **Windows desktop app** (Electron) and an **Android APK** (Capacitor) —
same name, same icon, same UI, same calculation engine everywhere.

![Version](https://img.shields.io/badge/version-1.3.1-2563eb?style=for-the-badge)
![Web](https://img.shields.io/badge/Web-PWA-1d4ed8?style=for-the-badge)
![Windows](https://img.shields.io/badge/Windows-Desktop-0ea5e9?style=for-the-badge)
![Android](https://img.shields.io/badge/Android-APK-22c55e?style=for-the-badge)
![Data](https://img.shields.io/badge/data-100%25%20local-16a34a?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-334155?style=for-the-badge)

[**🌐 Website**](https://dawood-me.github.io/trading-journal/) ·
[**▶ Open Web App**](https://dawood-me.github.io/trading-journal/app.html) ·
[**⬇ Windows + APK downloads**](https://github.com/dawood-me/trading-journal/releases/latest) ·
[**📜 Changelog**](CHANGELOG.md)

</div>

---

## 📸 Preview

<div align="center">
<img src="assets/preview-dashboard.png" width="49%" alt="DCT Trade Journal dashboard preview" />
<img src="assets/preview-calculator.png" width="49%" alt="DCT Trade Journal calculator preview" />
</div>

> Preview panels — open the [web app](https://dawood-me.github.io/trading-journal/app.html) for the real thing. No account, works offline after first load.
>
> 🖼️ **Design variants archive:** every version's screenshots are saved in
> [docs/variants/](docs/variants/README.md) so variants can be compared
> side by side (v1.0.0 → v1.3.1). Latest audit screenshots (desktop, mobile, landing and the
proposed **Variant A: Terminal Compact**) live in
[docs/variants/v1.3.1-audit/](docs/variants/v1.3.1-audit/).

## ✨ Features at a glance

| Area | What you get |
|---|---|
| 📓 **Journal** | Full trade logging, auto PnL, planned R:R + breakeven win rate live while typing, pre-trade checklist, psychology tags, chart screenshots, search & filters |
| 🧮 **Calculator** | Lot Size · P&L · Risk:Reward · Pips · Growth Tools for XAUUSD, EURUSD, GBPUSD, XAGUSD, USOIL, DXY |
| 📊 **Analytics** | Equity curve, calendar heatmap, R-multiple distribution, PnL by weekday/hour, playbook + tag analytics, week/month period reports, streaks, max drawdown |
| 🛡️ **Discipline** | Risk guardrails (daily loss limit, max trades/day, max risk % warning), discipline score from your checklist, monthly goal progress |
| ✎ **Daily Review** | Session stopwatch, today's PnL, reflection + tomorrow's goals, past reviews |
| 💾 **Your data** | 100% local storage, JSON backup/restore, CSV export + MT4/MT5 statement import, screenshot gallery, sample data, keyboard shortcuts |
| ☁️ **Sync-ready** | PostgreSQL/Supabase schema + queries + offline sync layer built in — one database will connect web, Windows and Android |

---

## 📖 How to use every feature

### 1. Dashboard
Your home screen: account balance (starting balance + total PnL), total PnL, win rate,
profit factor, equity curve and recent trades — plus your **discipline score**, a
**monthly-goal progress bar** (once you set a goal in Settings), a **calendar heatmap**
of this month's daily PnL, and an insight line naming your strongest market/mindset.
If a **risk guardrail** is close or hit (daily loss limit, max trades per day), a banner
tells you to slow down or stop. Quick buttons jump to **New trade** or the
**Position calculator**. Set your name and starting balance once in **Settings** so the
numbers mean something.

### 2. Journal — log a trade
1. Press **New trade** (or the `N` key anywhere).
2. Fill **symbol, market** (Forex / Crypto / Commodities / PSX / Indices / Stocks),
   **direction** (LONG/SHORT), **open/close time**, **entry, exit, SL, TP, lot size**.
3. **PnL calculates itself** for known instruments — or type a manual PnL to override.
   Planned **R:R** and the **breakeven win rate** update live while you type, so you see
   if the trade is worth taking before you save it.
4. Tick the **pre-trade checklist** honestly (setup in my playbook · stop loss defined ·
   position sized by risk · calm mind, no FOMO/revenge · entry trigger confirmed) — it
   feeds your discipline score. Tag the **setup/strategy** and **timeframe**, then the
   psychology: **emotion**
   (calm, FOMO, revenge, …) and a **1–5 execution rating**.
5. Write the **explanation, doubts, mistakes and lessons**, add **tags**, and attach a
   **chart screenshot**.
6. Save. Later, **search** by symbol/text and **filter** by market, result (win/loss)
   and month. Click any trade for its full detail panel; delete asks for confirmation.

### 3. Calculator — five tabs, exact formulas
Instruments with correct pip values/sizes: **XAUUSD · EURUSD · GBPUSD · XAGUSD · USOIL · DXY**
(from Dawood's original calculator v5.0, unit-tested).

| Tab | How to use it | Example |
|---|---|---|
| **Lot Size** | Balance + risk % + stop loss (price **or** pips) + optional TP → exact lot, $/pip, TP profit, max loss, R:R, margin estimate. Risk preset chips (0.5% / 1% / 2%) for speed. | $5,000 balance, 1% risk, 50-pip SL on XAUUSD → **0.10 lot**, $50 max loss; 100-pip TP → **+$100, R:R 1:2** |
| **P&L** | Instrument + direction + lot + entry/exit (or signed pips) → profit/loss in $. | 0.10 lot gold, +100 pips → **+$100** |
| **Risk : Reward** | Entry, SL, TP → R:R ratio, breakeven win rate, max loss/profit at your lot. | R:R 1:2 → you only need to win **33.3%** to break even |
| **Pips** | Two prices → distance in pips, points and $ value at your lot. | 2650.00 → 2655.00 on XAUUSD = **50 pips** |
| **Growth Tools** | Compounding projector (balance, % per period, periods), drawdown-recovery calculator, breakeven win rate + expectancy in R. | −20% drawdown needs **+25%** just to get back to even |

💡 In **Lot Size**, hit **“Log this setup → Journal”** and the instrument, direction,
entry, SL, TP and lot are pre-filled in a new journal entry — size it, take it, log it.

### 4. Analytics
Everything is computed from your journal automatically: **equity curve**, **calendar
heatmap**, **daily PnL bars**, **win/loss donut**, win rate, **profit factor**,
**expectancy**, average win/loss, best/worst trade, **win/loss streaks**,
**max drawdown** and your **discipline score** — plus:

- **Period reports** — this week / this month: PnL, trades, win rate, best day.
- **R-multiple distribution** — how your results actually spread in R (PnL ÷ planned
  risk), with average R; trades without a computable planned risk are counted as skipped.
- **PnL by day of week** and **by hour** (open time) — find your best and worst sessions.
- **Playbook table** — per setup: trades, win %, net PnL, profit factor, expectancy,
  avg R (setups under 10 trades are flagged as a small sample).
- **Tag analytics** — worst first, so you see exactly what each habit tag costs you.
- PnL **breakdowns by market, symbol, emotion and setup**, and a **chart gallery** of
  every trade screenshot — click one to open that trade.

### 5. Daily Review + session stopwatch
- The **session stopwatch** in the top bar tracks focused trading time. It starts
  **manually only** (press Start — it never auto-starts), shows a blinking green dot
  while running, and keeps a **daily total** under the clock so you know how long
  you actually sat at the charts. Elapsed time is saved as you go, so reopening the
  app keeps today's total.
- **Daily Review** shows today's PnL, session time and today's trades. Write a short
  **reflection** and **tomorrow's goals**; past reviews stay listed below.
- A **live clock** sits in the top bar on every screen.

### 6. Settings, backup & data tools
- **Trading settings:** your name, currency symbol, starting balance, default risk %,
  default leverage (used for margin estimates).
- **Risk guardrails:** daily loss limit, max trades per day, max risk % per trade
  (warn) and a monthly goal — `0` turns each off. Hit a limit and the dashboard tells
  you to stop; the monthly goal shows as a progress bar on the dashboard.
- **Export backup (JSON)** — full snapshot (`dct-trade-journal-backup-<date>.json`);
  **Restore backup** brings it back on any device.
- **Export trades (CSV)** for Excel/Sheets; **Import trades (CSV / MT4 / MT5)** accepts
  a DCT Trade Journal export or an MT4/MT5 statement CSV — balance rows are skipped
  automatically, and imported trades stay out of the discipline score.
- **Load sample data** to explore with realistic trades (tagged `sample`, delete anytime).
- **Delete all data** wipes everything after confirmation. Back up first!
- **About** card shows the app version; data stays on your device — no account, no cloud.

### 7. Keyboard shortcuts

| Key | Action |
|---|---|
| `N` | New trade |
| `C` | Calculator |
| `D` | Dashboard |
| `Ctrl + S` | Save the open form |
| `Esc` | Close / cancel |

Shortcuts pause automatically while you are typing in a field.

### 8. Install it everywhere
- **Web / PWA:** open the [web app](https://dawood-me.github.io/trading-journal/app.html),
  then browser menu → **“Add to Home screen” / “Install app”**. It gets the DCT Trade Journal icon,
  opens full-screen and works **offline**.
- **Windows:** download the installer (or portable `.exe`) from
  [Releases](https://github.com/dawood-me/trading-journal/releases/latest) and run it.
  Data lives in a `journal-data.json` file in your app-data folder.
- **Android:** download the **APK** from the same release and install it
  (allow “install from this source” if Android asks). The PWA above is the zero-install alternative.

---

## 🚀 Run / build it yourself

**Web (no install):** open the GitHub Pages link above, or serve the folder:
```bash
npx serve .        # or: python -m http.server
```

**Desktop (development):**
```bash
npm install
npm start
```

**Build Windows installer + portable exe:**
```bash
npm run build      # output in dist/
```

**Android APK:** push a version tag or run the *Build DCT Trade Journal Android APK* workflow —
CI builds a debug-signed, directly installable APK and attaches it to the Release.
(Release/Play Store signing needs Dawood's keystore later; the app icon comes from
`assets/icon.png` — Capacitor generates every Android size from it.)

**Tests:**
```bash
npm test           # calculation engine unit tests (node --test)
```

**Branching:** `main` is stable and release-tagged only (Pages deploys from it) —
never commit to it directly. Work happens on `feature/*` / `fix/*` branches off
`develop`, merges back into `develop` via PR once tests pass, and a release PR
`develop` → `main` + a `vX.Y.Z` tag ships it (Windows exe + APK build automatically).
Urgent live bugs use `hotfix/*` off `main`, then back-merge to `develop`.
Full strategy: [docs/VERSIONING.md](docs/VERSIONING.md).

## 🗂️ Architecture

One vanilla-JS codebase, no build step for the web, no CDN dependencies (offline-safe):

```
index.html            Landing website (GitHub Pages root)
app.html              The app (PWA entry; Electron + Capacitor load this exact UI)
assets/               DCT Trade Journal icon (all sizes), favicon, banner, previews
css/app.css           DevServices CTA theme — dark navy, blue gradient, curves & glow
css/landing.css       Landing website styles
js/calc.js            Pure calculation engine (unit-tested vs. the Python original)
js/store.js           Persistence (localStorage / Electron file bridge), sync queue
js/charts.js          Dependency-free canvas charts
js/sync.js            Offline queue + Supabase REST adapter (off until configured)
js/app.js             UI: Dashboard · Journal · Calculator · Analytics · Review · Settings
electron/main.cjs     Secure Electron shell (contextIsolation on, no nodeIntegration)
capacitor.config.json Android wrapper (appName: DCT Trade Journal)
manifest.webmanifest  PWA manifest (+ sw.js offline service worker)
database/             schema.sql + queries.sql (PostgreSQL / Supabase)
docs/DATABASE.md      Database & sync plan
docs/VERSIONING.md    Version rules + release process
docs/variants/        Screenshot archive of every design variant/version
CHANGELOG.md          Every version, what changed
tests/calc.test.js    Formula tests
.github/workflows/    Windows + APK build & release automation
```

## ☁️ Database plan (next step)

The database layer is **already built**: `database/schema.sql` (profiles, trades,
daily reviews, sessions, settings — indexes, `updated_at` triggers, soft delete,
Row Level Security so each user only sees their own rows), `database/queries.sql`
(CRUD, incremental sync pull, stats, equity curve, heatmap, streaks, search) and
`js/sync.js` (offline change queue + Supabase REST adapter, last-write-wins).
Next step: create the Supabase project, run the schema, add login, flip sync on —
then web, Windows and Android share **one database**. Full plan: [docs/DATABASE.md](docs/DATABASE.md).

## 📜 Version history

Full details in [CHANGELOG.md](CHANGELOG.md) · rules in [docs/VERSIONING.md](docs/VERSIONING.md)

| Version | What changed |
|---|---|
| **v1.3.1** | Compact session bar: slim pill, blinking green running dot, today's total under the clock, elapsed persisted; timer is manual-Start only. Design audit screenshots + Variant A proposal in `docs/variants/v1.3.1-audit/`; tests 29/29 |
| **v1.3.0** | Improvement cycles 1–10 complete (v1.2.1–v1.3.0): mature steel terminal palette, single-source version, table density + Result R, professional charts, dashboard hierarchy, trade-form sections, calculator lot round-down + actual risk, analytics depth (payoff/recovery/underwater/hold time), mobile frosted tab bar, mature landing, accessibility/performance polish |
| **v1.2.0** | Perfection pass: tilt meter, deterministic insights, first-run checklist, data-safety/backup health, professional grid + AA contrast + 44pt targets + safe-area, research round 2 in `docs/DESIGN-RESEARCH.md`, v1.2.0 variant screenshots, tests 25/25 |
| **v1.1.0** | Renamed to **DCT Trade Journal** by DevServices + new logo everywhere; research-driven design overhaul (app + landing); risk guardrails, pre-trade checklist + discipline score, monthly goal, calendar heatmap, R distribution, weekday/hour PnL, playbook + tag analytics, period reports, MT4/MT5 import, screenshot gallery; Apple-feel refinement (SF type, frosted glass, spring motion, pill CTAs) + variant screenshots archive in `docs/variants/`; Windows CI `GH_TOKEN` fix |
| **v1.0.1** | One name + one icon in every size + favicon + social banner, applied consistently (web, Windows, APK, website); beautiful README with full usage guide; CHANGELOG + versioning docs; About card in Settings |
| **v1.0.0** | First polished release: merged Bloomberg-style journal prototype + Python calculator v5.0 into one app; DevServices CTA theme; analytics, daily review, growth tools, CSV/JSON data tools; secure Electron shell; GitHub Actions Windows + APK builds; database layer ready |

## 🛣️ Roadmap

**Next design iteration**
- [ ] **Variant A: Terminal Compact** — KPI strip first, hero retires after
  onboarding, higher data density (from the v1.3.1 design audit; competitors
  TradeZella / TraderSync / Edgewonk put data first)

**Finance models (researched 2026-12-30, build in this order)**
- [ ] **Sizing stack** — fixed-fractional 0.5–1% + ATR stop suggestion + open-risk total in the calculator
- [ ] **Expectancy dashboard** — R expectancy, profit factor, SQN, setup/session/regime slices
- [ ] **Drawdown governor** — automatic risk step-down at −5% / −10% / −15% from equity peak
- [ ] **Monte Carlo panel** — ruin/drawdown probabilities from journal R history
- [ ] **Regime tag** on every trade + macro bias flag (real yields + DXY, FRED free data)
- [ ] **XAUUSD daily bias card** — weighted driver scorecard (real yield, dollar,
  trend, breakeven, COT, oil, VIX) fed by a Python/OpenBB-style data pipeline into
  Supabase; bias filter, never an auto-trading signal
- [ ] COT percentile + seasonality context; fractional Kelly last, advisory ceiling only

**Platform**
- [ ] Connect the shared database (Supabase) — sync web ↔ Windows ↔ Android
- [ ] Login (same account on all three apps)
- [ ] Release-signed APK (keystore) for Play Store readiness
- [x] Trade calendar heatmap view (dashboard + analytics)
- [ ] Screenshot cloud storage

## ⚠️ Honest status

- Data is **100% local** today (localStorage / desktop file). The Supabase schema,
  queries and sync layer are built and in `database/`, but **not connected yet** —
  no cloud sync and no login until that step is done.
- The Android APK is **debug-signed** (installable for personal use); Play Store
  release signing needs Dawood's keystore.
- Analytics/insights are deterministic calculations from your own journal — no AI
  predictions, no signals, no financial advice.
- v1.3.1 session-timer redesign is tested locally (29/29 unit tests, desktop +
  mobile audit screenshots); real-device checks continue after release.

---

<div align="center">

<img src="assets/icon.png" width="64" alt="DCT Trade Journal icon" />

Built by **Dawood Tariq** · [DevServices](https://devservices-pk.vercel.app/) · Khanewal, Punjab, Pakistan

[Website](https://devservices-pk.vercel.app/) ·
[Email](mailto:reach.dawoodtariq@gmail.com) ·
[WhatsApp](https://wa.me/923092927512) ·
[LinkedIn](https://linkedin.com/in/dawood-capital) ·
[GitHub](https://github.com/dawood-me)

*DCT Trade Journal v1.3.1 — Plan the trade. Size the position. Log the result. Review the lesson.*

</div>
