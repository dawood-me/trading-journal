<div align="center">

<img src="assets/icon.png" width="96" alt="Trading Journal icon" />

# Trading Journal — DevServices

### Complete trading journal + position-size calculator by Dawood Tariq

**One codebase, three apps + website:** landing site, web app/PWA (GitHub Pages), Windows desktop app (Electron) and Android APK (Capacitor) — sharing the exact same UI and calculation engine.

![Version](https://img.shields.io/badge/version-1.0.0-2563eb?style=for-the-badge)
![Platform](https://img.shields.io/badge/platform-Web%20%2B%20Windows-1d4ed8?style=for-the-badge)
![Data](https://img.shields.io/badge/data-100%25%20local-22c55e?style=for-the-badge)

</div>

---

## ✨ Features

### 📓 Journal
- Full trade logging: symbol, market (Forex / Crypto / Commodities / PSX / Indices / Stocks), LONG/SHORT, open/close time, entry/exit, SL/TP, lot size
- **Auto PnL** for known instruments (or manual override), planned R:R + breakeven win rate shown live while typing
- Setup/strategy + timeframe tagging, psychology (emotion + 1–5 execution rating)
- Explanation, doubts, mistakes, lessons, tags, chart screenshot attachment
- Search + filter by market, result and month; detail panel per trade; delete with confirmation

### 🧮 Calculator (formulas from Dawood's calculator v5.0)
Instruments: **XAUUSD · EURUSD · GBPUSD · XAGUSD · USOIL · DXY** (correct pip values/sizes)

| Tab | What it does |
|---|---|
| **Lot Size** | Balance + risk % + SL (price or pips) → lot, $/pip, TP profit, max loss, R:R, margin estimate, risk presets, one-click "log this setup" |
| **P&L** | Entry/exit or signed pips → profit/loss |
| **Risk : Reward** | R:R, breakeven win rate, max loss/profit |
| **Pips** | Price move → pips, points, $ value |
| **Growth Tools** | Compounding projector + drawdown-recovery calculator |

### 📊 Analytics & Review
- Equity curve, daily PnL bars, win/loss donut
- Win rate, profit factor, expectancy, avg win/loss, best/worst, streaks, max drawdown
- PnL breakdowns by market, symbol, emotion and setup
- Daily review: today's PnL, session stopwatch time, reflection + tomorrow's goals, past reviews
- Session stopwatch with daily total, live clock

### 💾 Data
- 100% local: browser storage on web, `journal-data.json` in the app-data folder on desktop
- JSON backup/restore, CSV export/import, sample data loader, keyboard shortcuts (`N` new trade, `C` calculator, `D` dashboard, `Ctrl+S` save)

## 🚀 Run it

**Web (no install):** open the GitHub Pages link for this repo, or serve the folder:
```bash
npx serve .        # or: python -m http.server
```

**Desktop (development):**
```bash
npm install
npm start
```

**Android APK:** push a version tag or run the *Build Android APK* workflow — CI builds a debug-signed, directly installable APK (release/Play Store signing needs Dawood's keystore later). Or install the PWA from the web app today.

**Build Windows installer + portable exe:**
```bash
npm run build      # output in dist/
```
Or push a version tag (`v1.0.0`) — GitHub Actions builds on Windows and attaches the `.exe` files to the Release automatically.

**Tests:**
```bash
npm test           # calculation engine unit tests (node --test)
```

## 🗂️ Structure

```
index.html            Landing / marketing website (GitHub Pages root)
app.html              Web app entry (PWA; Electron + Capacitor load this)
css/app.css           DevServices CTA theme — dark navy, blue gradient, curves & glow
js/calc.js            Pure calculation engine (unit-tested)
js/store.js           Persistence (localStorage / Electron file bridge)
js/charts.js          Dependency-free canvas charts (offline-safe)
js/app.js             UI: Dashboard · Journal · Calculator · Analytics · Review · Settings
electron/main.cjs     Secure Electron shell (contextIsolation on, no nodeIntegration)
capacitor.config.json Android wrapper config (APK built in CI)
manifest.webmanifest  PWA manifest (+ sw.js offline service worker)
database/             PostgreSQL/Supabase schema + key queries (see docs/DATABASE.md)
electron/preload.cjs  Minimal data bridge
tests/calc.test.js    Formula tests vs. the original Python calculator
.github/workflows/    Windows build + release automation
```

## 📜 Version history

| Version | What changed |
|---|---|
| **v1.0.0** | First polished release: merged Bloomberg-style journal prototype + Python calculator v5.0 into one app; DevServices CTA theme; analytics, daily review, growth tools, CSV/JSON data tools; secure Electron shell; GitHub Actions Windows builds |

---

<div align="center">

Built by **Dawood Tariq** · [DevServices](https://portfolio-web.great-site.net/) · Khanewal, Punjab, Pakistan

*Plan the trade. Size the position. Log the result. Review the lesson.*

</div>
