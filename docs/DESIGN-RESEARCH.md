# DCT Trade Journal — Design Research

> Research date: 2026-12-28 (PKT). Scope: trading-journal competitors
> (TradeZella, TraderSync, Edgewonk, Tradervue, TradesViz, Journalytix) plus
> Linear/Stripe-level dark fintech dashboard polish.
> Constraints applied throughout: dark navy + blue gradient identity is kept,
> no AI slop, inline SVG icons only (no emoji icons), offline-capable
> (no CDN fonts, no CDN libraries), one codebase for web / Windows Electron /
> Android (Capacitor). Every pattern below ends in **Adopt** or **Reject**
> for DCT Trade Journal specifically — not generic praise.

Current baseline read from `css/app.css` / `css/landing.css` (so recommendations
are deltas, not a rewrite): `--bg:#0b1220`, `--panel:#131e33`,
`--line:rgba(148,163,184,.16)`, `--blue:#2563eb`, `--grad:135deg #3b82f6→#1d4ed8`,
`--green:#22c55e`, `--red:#ef4444`, radius 14/10px, sidebar 238px, system font
stack, tabular-nums already on KPIs/table cells. That foundation is sound;
the work is hierarchy, restraint, and consistency.

---

## 1. Competitor snapshots — what each actually teaches

| Product | Signature strength | Signature weakness | Lesson for DCT Trade Journal |
|---|---|---|---|
| **TradeZella** | Visual-first: P&L calendar heatmap, equity curve, win-rate at a glance; sidebar separating Journal / Reports / Learning; Reports 2.0 template (highlight cards → 2 charts → summary table) lifted report views +15.38% | Feature density ambushed new users; analytics ignored because too hard to read before the redesign; no free plan, AI/replay paywalled | One report template everywhere; calendar as a first-class view; hierarchy before depth |
| **TraderSync** | "Click any number to see the trades behind it"; reports split by hour/weekday/setup/symbol; monthly calendar with weekly totals; tags (setup + mistake) drive every report; what-if curve vs real curve | Dense, broker/AI-led marketing; mobile lags; depth over clarity | Drill-down from every KPI/chart segment; weekly-total column in calendar; mistake-cost ranking |
| **Edgewonk** | Psychology layer (Tiltmeter, mental tags, session report cards); dark-mode-first, widget dashboard; Dec 2026 table redesign: coloured left bar for win/loss, star + note dot on left, Net P&L pinned right, Cmd/Ctrl+K metric search | Densest UI of the set, 1–2h setup, no native mobile app, cramped on phones | Left outcome bar + right-pinned P&L in tables; discipline/psychology as data, not decoration; command-palette search later |
| **Tradervue** | Fast, mathematically robust reports (cumulative P&L, cumulative drawdown, expectancy, exit efficiency); calendar → day → trade drill-down; shareable trade links | "Classic web" spreadsheet look, text-heavy dashboard, no widgets, dated, no mobile app | Proof that speed + correct math beats decoration; also proof that looking dated kills trust — do not copy the surface |
| **TradesViz** | 80+ charts free / 600+ stats paid, grouped tables (by symbol/tag/day), PnL calendar month/week/year with per-day profit + trade count + W/L counts, year heatmap, R-value calendar mode, tag ranking by PnL | Overwhelming choice (600 widgets, custom-dashboard builder); steep setup; quantity as marketing | Grouped-table toggle and tag ranking; calendar cell must carry count + W/L, not just colour. Reject the widget-builder sprawl |
| **Journalytix** (Jigsaw/daytradr) | Day Overview (open/closed/running P&L + risk in one screen), journal-at-fill capture, hashtags in notes become filters, Profit Seeker: click any segment and the whole view re-filters; what-if rule testing (daily stop, stop after 2 losers) | Tied to daytradr/Rithmic futures workflow, not a standalone retail product; institutional density | Cross-filtering (click a bar/day/tag → everything updates); "test a rule on your own history" as a calculator-adjacent feature; capture reason while fresh |
| **Linear** | Dark-first restraint: near-black elevation ladder, hairline translucent borders, one accent colour, 13px/510 rows, 4px spacing grid, 100–160ms motion, keyboard-first | Density (28px rows) is desktop/keyboard-specific; near-monochrome would erase DCT Trade Journal's navy/blue identity | Elevation ladder + hairlines + one-accent discipline, at DCT Trade Journal density |
| **Stripe** | Tables as primary interface: right-aligned tabular numerals, muted gridlines, inline sparklines, drill-downs that never lose your place; one hero metric visualised, everything else numeric; gradient used once, deliberately | Light-first dashboard; gradient card is copied by every fintech clone | Chart is the summary, table is the truth; gradient budget: one surface per screen |

Sources for this table are listed in §12.

---

## 2. Layout & sidebar

**Observed:** TradeZella/Edgewonk/TradesViz all use a left sidebar separating
Journal / Reports(Analytics) / secondary tools; Linear uses 220–230px sidebar,
28px rows, 48px top breadcrumb bar; dashboard references converge on
sidebar 240–280px, top bar 56–64px, content capped ~1440–1600px, 12-column
grid, 16 or 24px gutters, summary → trend → breakdown → detail top-to-bottom.

**Adopt for DCT Trade Journal**
- Keep 238px sidebar (within range; no churn). Group nav under quiet section
  headers (11px, uppercase, `--faint`, letter-spacing 1.2px):
  *Journal* (Dashboard, Trades, Calendar), *Analyse* (Reports, Calculator),
  *System* (Settings / data). Section headers are how TradeZella/Edgewonk
  make 8–10 destinations scannable.
- Nav rows: 40px tall desktop (not Linear's 28px — DCT Trade Journal is also a
  touch Android app; 40px desktop / 48px touch target on mobile), 16px inline
  SVG icon + 14px/500 label, radius 8px, 8px gap icon→label.
- Active state: **subtle blue wash** `rgba(59,130,246,.14)` + `--sky` text +
  2px left indicator bar, instead of the current full-gradient pill.
  Gradient is a budget (see §10): spending it on every active nav item
  leaves nothing for the primary CTA / hero. Hover: `rgba(148,163,184,.08)`.
- Top bar: 56px, sticky, `rgba(11,18,32,.72)` + `backdrop-filter:blur(8px)`
  (already present — keep), view title 20px/600 left, contextual actions
  right (date-range segmented control, primary "+ Add trade"). Move the
  session stopwatch/clock into a quieter right cluster or the sidebar footer
  if it competes with the primary action — one primary action per screen.
- Content: max-width 1320px (keep), padding 24px desktop / 16px mobile,
  12-col mental grid, **one gutter size: 16px** everywhere (cards, KPI row,
  chart+side-list 8/4 split). Uneven gaps are the fastest "unfinished" tell.
- Page order on Dashboard: KPI strip → equity curve (8 cols) + calendar or
  ranked list (4 cols) → breakdown bars → recent trades table. Summary,
  trend, breakdown, detail — never chart-type grouping.

**Reject**
- Linear's 28px rows / 32px controls verbatim (fails touch, fails Android).
- TradesViz-style customisable widget dashboards / drag-to-arrange home
  (huge build cost, empty-state and persistence burden, most users never
  rearrange). Fixed, well-ordered layout + good defaults wins.
- Top-bar-only navigation (Tradervue) — fine for 4 sections, collapses as
  DCT Trade Journal grows; sidebar also matches Electron desktop expectations.
- Right context panel as a permanent third column (Linear detail views) —
  adopt only as a slide-over trade detail drawer, not permanent chrome.

## 3. Typography scale

**Observed:** Linear: one family, weights 400/510/590/680 (never true bold),
13px rows/meta, 14–15px body, tight negative tracking at display sizes.
Dashboard references: 14px base UI text, 24px page title, 14px/500 card
title, 28–36px hero stat, three weights max, `tabular-nums` on every
comparable number.

**Adopt**
- Keep the system stack (`-apple-system, "Segoe UI", Roboto, …`) — it is the
  offline-correct choice and renders natively on Windows/Android/web.
  **No Google Fonts / CDN font.** If a bundled font is ever wanted, it must
  ship in the repo (woff2, subset) and work in Electron/Capacitor offline;
  until then system stack + weight discipline is the design.
- Scale (px / line-height / weight):
  - Display (landing hero): clamp(38, 6.4vw, 64) / 1.05 / 700, tracking −0.02em
  - Page title: 20 / 1.25 / 600, tracking −0.01em
  - Section head: 16 / 1.35 / 600
  - Card title: 14 / 1.4 / 600 (with 12.5px muted suffix for context)
  - Body / table: 14 / 1.5 / 400; dense table cells 13.5px is acceptable
  - Meta / caption: 12.5 / 1.45 / 400 `--muted`
  - KPI label: 11 / 1.3 / 600 uppercase, tracking 1.2px, `--muted`
  - KPI value: 28 / 1.1 / 650; hero KPI (Net P&L) 32–36px
  - Micro (badges, calendar counts): 11 / 1.3 / 600
- Weights: 400 body, 500 labels/nav, 600 headings/values. Drop 750/800/850
  everywhere except the landing display headline — heavy weights on dark
  navy read as shouting and are the current UI's main "AI-generated" tell.
- `font-variant-numeric: tabular-nums` on **all** numbers that align or
  update: KPIs, table numerics, calendar cells, clock/stopwatch, calculator.
- Numbers: sign always shown for P&L (`+$312.40`, `−$186.25`), compact form
  in tight cells (`+$312`), full form in detail. Currency symbol smaller /
  muted is optional; sign + colour carry the meaning.

**Reject**
- Inter/Berkeley Mono via CDN (breaks offline; Linear's exact weights are
  not available in system stacks — approximate with 500/600).
- Mono font for all numbers (current side-stats do this) — tabular system
  numerals align without the terminal look; reserve `--mono` for IDs/code.
- Uppercase + wide tracking on anything longer than a 2–3 word label.

## 4. Cards & KPI presentation

**Observed:** TradeZella Reports 2.0: highlight cards on top of every report,
each metric with change vs previous period; mobile summary = 2-column metric
grid. Edgewonk dashboard: Net P&L, win rate, profit factor, avg win/loss,
day win-rate as cards **with deltas vs previous period**, plus a Risk &
Behaviour strip (max drawdown, expectancy, avg duration, streak, best/worst
day). Stripe: hero metric card = small label, ~40px number, sparkline or
delta below, 24px padding; one hero metric visualised, rest numeric.
Dashboard guidance: 3–5 KPIs max on top, each = label + value + change
badge (+ optional 12-period sparkline, last point marked); one framed KPI
strip with dividers can beat four loose boxes; delta colour means
good/bad, not up/down (falling drawdown = green).

**Adopt**
- Dashboard KPI strip: **5 max** — Net P&L (hero, larger), Win rate,
  Profit factor, Expectancy (per trade, in R if risk set), Max drawdown.
  Everything else (avg win/loss, streak, best/worst day, trade count) goes
  in a secondary "Risk & behaviour" strip of quiet stat rows, Edgewonk-style.
- KPI card anatomy (fixed order): label (11px uppercase muted) → value
  (28px/650 tabular) → delta row: `▲ 12.4% vs prev 30d` as a small pill
  (translucent green/red fill 12%, coloured text) **or** sparkline.
  Net P&L gets the sparkline (daily cumulative, 56×28px, 1.5px stroke,
  end dot); win-rate/profit-factor get delta pills. Not both on every card.
- Delta semantics: colour = good/bad. Drawdown down = green ▲/▼ arrow still
  shows direction; pill colour shows judgement. Always name the comparison
  period ("vs prev 30d") — a delta without a period is decoration.
- Card shell: `--panel` bg, 1px `--line` border, radius 12px, padding 20px
  (16px compact/list cards). Card header row: title left, quiet action/
  range control right. No drop shadow on flat cards (see §11).
- Every KPI is clickable → filtered trade list behind it (TraderSync's
  "click any number to see the trades behind it"). Cursor + hover border
  `rgba(96,165,250,.35)` signals it.
- Insight line under the strip, plain words, computed locally (no AI claim):
  e.g. "Tuesdays are your worst day: −$412 over 9 trades." TradeZella's
  insight banners / plain-language cards are the pattern; the computation
  is simple grouping DCT Trade Journal already has. One insight, dismissible —
  not a feed of cards.

**Reject**
- 8–14 equal KPI tiles (current auto-fit grid invites this) — equal size
  says nothing matters most.
- Donut/pie for win rate as a KPI (a number + delta reads faster; donut
  only in Reports with ≤5 slices and a centre label).
- Gamified single "score" as dashboard hero (Zella Score / Edge Score)
  unless DCT Trade Journal defines it transparently from discipline inputs
  (plan adherence, risk respected) and shows the formula. An unexplained
  score is AI slop; a defined discipline strip is not.
- Gradient-filled KPI cards (Stripe-clone tell). Gradient budget: primary
  CTA + landing hero/final CTA + brand mark. Nowhere else.

## 5. Equity curve & chart styling

**Observed:** TradeZella/TraderSync/TradesViz: equity curve + drawdown,
running P&L per trade, compare/what-if second curve, MFE/MAE. Tradervue's
five core reports include Cumulative P&L and Cumulative Drawdown as separate
first-class charts. Chart guidance: one accent series, comparison dashed
neutral, quiet axes/gridlines, tooltips carry exact values, bars start at
zero, no 3D/shadow/gradient bars, legend ≤5 entries or wrong chart.

**Adopt**
- Equity curve is the dashboard's one big chart: 8 cols, ~280px tall
  (mobile 200px). 2px `--blue3` line, area fill gradient
  `rgba(59,130,246,.18) → transparent` under the line only, end dot (4px,
  white core) + end value label. **Zero baseline**: dashed
  `rgba(148,163,184,.35)` line at 0; area/line turns red-tinted below zero
  only if trivial in the canvas code — otherwise keep blue line + red
  zero-crossing marker; do not fake it with two mismatched series.
- Drawdown as a synced subplot under equity (height ~64px, red translucent
  area, % or currency toggle), sharing the x-axis and crosshair —
  Tradervue/Edgewonk pattern, more honest than a second full chart.
- Crosshair + tooltip on hover/tap: date, cumulative P&L, day P&L, trade
  count, drawdown. Tooltip = `--panel2`, 1px line, radius 8, 12.5px tabular.
- Range segmented control (7D / 30D / 90D / All) top-right of the card;
  previous-period comparison as dashed `--faint` line, labelled in the
  header, never a rainbow legend.
- Breakdown charts (by weekday, hour, setup, symbol): horizontal bars,
  sorted by value, diverging from a centre zero (green right / red left,
  translucent fills, solid value label at bar end). Click a bar → cross-
  filter trades (Journalytix Profit Seeker pattern, scoped to one click).
- Calendar heatmap cross-analysis (weekday × setup/hour) is a Reports-page
  extra, TradeZella-style, with a metric switch (P&L / win rate / count).
  P1, not dashboard.
- Axes: 11px `--faint` labels, max 4 y-ticks, horizontal gridlines only at
  `rgba(148,163,184,.08)`, no chart border, no axis titles (card title
  carries the question: "Net P&L by weekday", PostHog insight-card rule).

**Reject**
- Dual-axis charts, pie >4 slices, 3D, shadowed/glossy bars, gradient bars.
- Candlestick/price charts with entry-exit markers (TraderSync/TradesViz/
  Tradervue) — needs market data; offline DCT Trade Journal cannot do it honestly.
  Running-P&L-per-trade mini chart is possible from journal data alone; P2.
- Animating chart draw-in on every view change. One 160ms fade; data
  changes are instant. Slot-machine motion erodes trust in numbers.

## 6. Calendar heatmaps

**Observed:** The single most copied pattern in the category. TradeZella:
month coloured by P&L, click a red day → that day's trades/notes/screenshots.
TraderSync: month grid Mon–Fri + **weekly total column**, full + compact
value per cell. TradesViz: month/week/year, per-day profit + trade count +
W/L counts, year heatmap (GitHub-style), R-value mode. Edgewonk: calendar
return % measured against balance at period start. Journalytix: calendar →
day overview drill-down.

**Adopt**
- Month view: 7 columns (Mon–Sun, weekends muted/empty) **+ weekly total
  column** on the right (TraderSync). Cell: date number top-left (11px
  muted), day P&L centre (14px/600 tabular, compact `+$312`), bottom row
  `5 trades · 3W 2L` (11px muted). Today: blue ring. Selected: blue border.
- Colour = translucent wash, intensity by magnitude relative to the month's
  best/worst day, 4 steps each direction:
  green `rgba(34,197,94,.08/.16/.26/.38)`, red `rgba(239,68,68,.08/.16/.26/.38)`,
  text stays `--text`/pos/neg — never white-on-saturated. No-trade days:
  plain `--panel` with faint date. This restraint is what keeps a red month
  readable instead of alarming.
- Month header: month name, month Net P&L, win-day rate, prev/next buttons,
  and a P&L / R toggle if risk-per-trade is set (TradesViz R-mode).
- Click day → day drawer/page: that day's trades table + day note + session
  summary. Calendar is a navigation device, not just a picture.
- Year heatmap (52×7 small squares, same colour scale, tooltip per day) on
  the Calendar page below the month — cheap to render, high "consistency"
  payoff, works offline. P1.
- Mobile: cells shrink to date + compact P&L only (drop W/L row), weekly
  total becomes a row under each week or is hidden behind a toggle;
  tap targets ≥40px tall.

**Reject**
- Saturated solid green/red cells with white text (casino look, fails
  contrast at small sizes, punishes losing months visually).
- Economic-event/earnings overlays (TradesViz Pro) — needs a data feed,
  breaks offline honesty.
- Streak flames / gamified calendar badges.

## 7. Trade tables

**Observed:** Stripe: tables are the product — right-aligned tabular
numerals, muted gridlines, ~56px comfortable rows (compact tools 40–44px),
drill-down without losing place. Edgewonk Dec 2026: lighter tables, coloured
left-edge bar marks win/loss, star + note/screenshot dot on left, Net P&L
pinned right, columns appear only when data exists (SL/TP/R/fees), Cmd+K
metric search. TradesViz: grouped tables (symbol/tag/day) with per-group
PnL/win-rate/volume totals, advanced filter + multi-sort. TraderSync:
setups/mistakes tags split every report; tag ranking by cost.

**Adopt**
- Row anatomy: 3px left outcome bar (green/red/amber-open, Edgewonk) →
  date/time (muted, tabular) → symbol (600) + side badge (Long/Short pill,
  translucent) → setup/mistake chips (quiet outline, max 2 + "+n") →
  R multiple → Net P&L **right-aligned, rightmost data column, 600,
  pos/neg colour**. Star/note indicator as small SVG left of symbol.
- Header: 11px uppercase muted, sticky on scroll, sortable columns with a
  quiet arrow; numerics right-aligned in header and cells; text left.
- Row height 44px desktop / 52px touch; divider `rgba(148,163,184,.08)`;
  hover wash `rgba(59,130,246,.06)`; whole row clickable → trade detail
  drawer (notes, screenshots, checklist, psychology tags).
- Row actions (edit/delete) quiet icon buttons, visible on hover/focus
  (always visible on touch, in the drawer instead). No bright button
  columns.
- Toolbar above table: search input, filter chips (All / Long / Short /
  Winners / Losers / Open), date range, setup/tag filter, export CSV.
  Active filters shown as removable chips; result count + filtered Net P&L
  summary line ("23 trades · Net +$1,204") — the table summarises itself.
- Group-by toggle (None / Symbol / Setup / Day) with group subtotal rows
  (TradesViz), P1. Tag/mistake ranking table in Reports: tag, trades,
  win rate, Net P&L, avg R — sorted, minimum-trades guard (≥3) so small
  samples don't headline (TradesViz/TradeZella cross-analysis guard).
- Mobile: table becomes cards (symbol + P&L top row, meta second row,
  chips third). Never horizontal-scroll a 7-column table on a phone.

**Reject**
- Spreadsheet density / gridlines everywhere (Tradervue surface).
- Inline-edit-every-cell (Edgewonk quick-edit) for v1 — edit in drawer;
  accidental edits to financial records are worse than one extra click.
- Bulk-edit/multi-select until trade count demands it (P2; Edgewonk added
  it after years of requests).

## 8. Empty, loading & first-run states

**Observed:** TradeZella's pre-redesign failure was dropping new users into a
feature-dense dashboard with no orientation; TradesViz first login shows
empty charts/stats. Dashboard guidance: empty state = onboarding (what will
appear here, one clear action), skeletons shaped like content not spinners,
every card designed empty, zero shown as `0` not hidden, error state with
one recovery action.

**Adopt**
- First run (0 trades): dashboard does **not** show 5 zero KPIs + flat
  chart. Show one welcome card: what DCT Trade Journal does in one line, primary
  "Add your first trade", secondary "Load sample data" (clearly labelled,
  one-click removable) and "Import CSV" if supported. Sample data is how
  the calendar/equity value becomes tangible in 10 seconds — the exact
  moment TradeZella's onboarding was missing.
- Per-card empty (filtered to nothing): 40px muted icon tile (inline SVG,
  20px icon, `--panel2` bg, radius 10), one sentence ("No trades match
  these filters."), one action ("Clear filters"). Conversational, blames
  the filter, not the user.
- Zero-but-real values display as values: `$0`, `0%`, flat equity line at
  zero with the zero baseline visible. Hide delta pill when previous
  period is empty (show "— vs prev" muted, never `+∞%` / `NaN%`).
- Loading: skeleton blocks shaped like KPI/chart/table (translucent pulse,
  160ms fade-in of real content). Local-first data should make this rare —
  skeletons mainly for import/sync.
- Error (import failed, sync failed): sentence + what was preserved +
  one retry action. Never a bare red banner with a code.

**Reject**
- Emoji as empty-state illustration (current `.empty .big` pattern) —
  inline SVG line icons, consistent 1.5px stroke, `--faint` colour.
- Fake/demo numbers presented as the user's (sample data must be labelled
  and removable; landing screenshots must be real UI with sample data
  labelled as such if numbers are shown).
- Multi-step onboarding tours / coach-mark carousels. One welcome card +
  sample data + good empty states beats a tour nobody finishes.

## 9. Landing page — hero, features, social proof, pricing-style blocks

**Observed:** Linear/Stripe/Vercel pattern: outcome headline ≤12 words, one
dominant CTA + one secondary, real product UI above the fold (illustrations
and stock photos are out), logo/social-proof strip immediately below hero,
3–4 feature blocks framed as problems solved with product visuals, public
pricing with tiers named for who they're for, recommended tier highlighted,
FAQ, final CTA repeat. Trading journals specifically: TradeZella sells
"journal that fills itself" + 300+ reports + replay; TradesViz leads with a
concrete free-plan spec table ("plain specs, so you know exactly what you
are signing up for") and counts (250,000+ traders, 600+ stats); TraderSync
shows a real calendar month and setup-ranking as the visual proof;
Journalytix hero = "Turn Trade History Into Insight" + 5 verb phrases
(Know / Find / Test / Investigate / Feed the next plan).

**Adopt**
- Hero: outcome headline ≤12 words (e.g. "See exactly why you win and
  lose."), one-sentence subhead naming journal + calculator + platforms,
  primary CTA "Open DCT Trade Journal" (gradient), secondary "See how it works"
  (ghost, scrolls to features) or platform download. Trust line under CTA
  in 13px muted: "Free · Works offline · Web, Windows & Android" — only
  claims that are true.
- Hero visual: **real app screenshot** (dashboard with sample data) in a
  browser/device frame, slight perspective or straight-on with hairline
  border + soft shadow; phone screenshot beside/below on mobile. Replace
  hand-built fake KPI rows in the mockup with the actual preview images
  (`assets/preview-dashboard.png` already exists) so landing and product
  can never drift apart visually.
- Social proof, honestly: DCT Trade Journal has no customer logos/testimonials —
  **do not invent them.** Substitute proof that is real: platform strip
  (Web / Windows / Android icons), open-source/GitHub link, feature counts
  that are countable ("calendar, equity curve, R-multiples, position-size
  calculator"), DevServices attribution. When real users/quotes exist,
  add named quotes at decision points (under hero, beside pricing, above
  final CTA) — placement pattern from Stripe/Vercel, content only when true.
- Features: 3–4 blocks, problem → solution → visual. Suggested: (1) P&L
  calendar + equity curve ("Your month at a glance"), (2) setup/mistake
  analytics ("Find what your habits cost"), (3) risk calculator
  ("Size every trade before you take it"), (4) offline + everywhere
  ("Your journal, on every device, no account wall" — only if true).
  Alternating text/visual rows or a restrained bento (one wide + two
  narrow); feature icons = inline SVG in a blue-wash tile, not gradient
  emoji tiles.
- Pricing-style block even though free: 3 cards — Web / Windows / Android
  (or Free now / Pro later only if a real roadmap exists) with the
  recommended card highlighted by blue border + badge, plain-spec rows
  (TradesViz spec-table honesty), CTA per card. If everything is free,
  say "Free" big and list what's included; a fake paid tier is slop.
- FAQ (already present — keep), final CTA band (gradient, one headline,
  one button), footer with GitHub + DevServices + version.
- Landing and app share tokens (same navy/blue/radius/type scale) —
  design-system consistency between marketing and product is itself a
  trust signal (Linear/Stripe/Vercel).

**Reject**
- Fake logos, fake testimonials, fake trader counts, "trusted by 10,000+
  traders" without evidence. One caught fabrication costs more than the
  strip earns.
- 3D renders, stock photos of traders, candlestick-clip-art backgrounds,
  animated gradient blobs, glassmorphism panels over photos.
- Feature grid of 9–12 identical icon cards (the canonical AI-slop
  landing). Fewer, bigger, visual blocks.
- Pricing toggle theatre (monthly/annual) when there is one free tier.

## 10. Colour — profit green / loss red restraint

**Observed:** Linear/Vercel: chrome is monochrome, colour = state/meaning
only, status hues confined to dots/badges. Stripe: gradient once per
screen. Journals: green/red is the data language (calendar, P&L, bars) —
which is exactly why it must not also be the chrome language.

**Adopt — token discipline**
- Chrome: navy elevation ladder only.
  `--bg:#0b1220` (canvas) → `--bg2:#0f172a` (sidebar/topbar wash) →
  `--panel:#131e33` (card) → `--panel2:#16233c` (raised/inset/tooltip) →
  hover wash `rgba(148,163,184,.08)`. Borders: `--line` hairline default,
  `--line2` for inputs/strong separators. Elevation from border + surface
  step, not shadow.
- Brand blue: `--blue3:#3b82f6` interactive, `--sky:#93c5fd` text-on-dark
  accent, gradient `135deg #3b82f6→#1d4ed8` **budgeted**: primary CTA,
  brand mark, landing hero/final band. Active nav, selected chips/segments:
  blue wash + sky text (segmented control active may keep gradient — it is
  small and singular per card; decide once, apply everywhere).
- Semantic: `--green:#22c55e` / text-on-dark `#4ade80`; `--red:#ef4444` /
  text `#f87171`; `--amber:#f59e0b` open/warning only. Rules:
  1. Green/red appear only on P&L values, deltas, calendar washes, outcome
     bars, diverging bars, long/short badges. Never on headings, icons,
     borders of whole cards, or backgrounds at full saturation.
  2. Fills are translucent (8–16% for washes/pills, up to 38% calendar
     intensity); text carries the saturated colour.
  3. Long = green family, Short = red family is category convention —
     keep, but as translucent pills, and never let side colour compete
     with outcome colour in the same cell (side pill left, P&L right).
  4. Every green/red signal also has a non-colour cue: sign (+/−), arrow,
     or label (W/L, Long/Short) — colour-blind safe, greyscale-readable.
- Focus: 2px `--blue3` ring / `rgba(59,130,246,.35)` soft ring on all
  interactive elements, visible on navy. Hover states are washes, not
  brightness filters on whole cards.

**Reject**
- Neon green/red (`#00ff88`-style), purple/violet secondary accent
  (Stripe/Linear clone signal; DCT Trade Journal is blue), rainbow chart palettes
  (categorical palette max ~6, and DCT Trade Journal rarely needs >2: blue +
  neutral, green/red semantic).
- Gradient text, gradient borders on cards, glow shadows under every card.

## 11. Spacing, radius, shadow, motion, icons

**Observed:** Linear: 4px grid, gaps 4/8/12/16/24, radius 4/6/8/12/16 by
component size, shadows reserved for menus/dialogs, hairlines do elevation,
motion 100–160ms ease-out, never bouncy. Dashboard references: card padding
20–24, card gap 16, radius 8–12 consistent, content padding 24.

**Adopt**
- Spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 48. Card gap 16, section
  gap 24–32, card padding 20 (16 compact), page padding 24/16.
- Radius scale (tighten current 14/10): 6 chips/badges/small buttons,
  8 inputs/nav rows/segmented, 12 cards/KPI, 16 hero/drawer/modal,
  999 pills. One radius per component class, everywhere, landing included
  (landing feature cards 20px → 16px to match).
- Shadow: flat cards none; drawer/modal `0 24px 64px rgba(2,8,23,.55)`;
  landing device frame `0 34px 80px rgba(2,8,23,.6)` (keep); primary CTA
  may keep a soft blue shadow `0 10px 26px rgba(37,99,235,.35)` — one
  glowing element per screen max.
- Motion: 120–160ms `cubic-bezier(.25,.46,.45,.94)` for hover/fade/drawer;
  no bounce, no stagger-in on data, respect `prefers-reduced-motion`.
- Icons: single inline-SVG set, 16px nav / 20px empty-state / 24px feature,
  1.5px stroke, `currentColor`, round caps/joins (Lucide-style geometry,
  hand-inlined paths — no CDN icon font, no emoji, no mixed filled/outline
  styles). Define once as JS string constants or `<symbol>` sprite in the
  HTML so web/Electron/Android share them offline.
- Touch: interactive targets ≥40px (48px primary on mobile), table-row
  actions move into the drawer on touch.

**Reject**
- Glassmorphism as a system (blur only on sticky topbar/landing header,
  already present), neumorphism, heavy layered shadows on flat cards,
  spring/bounce easing, icon fonts, emoji icons, per-page radius drift.

## 12. Priority order for the redesign

**P0 — hierarchy & restraint (biggest perceived-quality jump, CSS-mostly)**
1. Weight discipline (drop 750–850), type scale in §3, tabular-nums everywhere.
2. KPI strip capped at 5, hero Net P&L + sparkline, delta pills with named
   comparison period, secondary risk/behaviour strip.
3. Active nav/chips → blue wash; gradient budget enforced.
4. Calendar cell anatomy + weekly total column + translucent intensity scale.
5. Table anatomy: outcome bar, right-pinned Net P&L, sticky header,
   filter summary line, mobile cards.
6. Empty/first-run states with SVG icons + sample-data path; remove emoji icons.
7. Landing hero with real screenshot, honest proof strip, 3–4 feature blocks.

**P1 — analytical depth (the journal patterns users actually return for)**
8. Equity + drawdown subplot, crosshair tooltip, range control, dashed compare.
9. Diverging breakdown bars (weekday/hour/setup/symbol) with click-to-filter.
10. Tag/mistake ranking table with minimum-sample guard; plain-words insight line.
11. Group-by table toggle; year heatmap; R-mode calendar toggle.
12. Day drawer from calendar; trade detail drawer from every number/row.

**P2 — power features (only after P0/P1 feel finished)**
13. Cmd/Ctrl+K search (trades, metrics, pages — Edgewonk/Linear pattern).
14. What-if rule tester on own history (Journalytix/TraderSync pattern:
    daily stop, stop after N losers — pure local computation, fits calculator).
15. Cross-analysis heatmap (weekday × setup) in Reports.
16. Bulk edit, custom layouts — only on demonstrated demand.

**Explicit non-goals:** broker auto-sync claims, AI coach, trade replay,
candlestick charts, social/mentor features, widget-builder dashboards,
paid-tier theatre. Each is a competitor headline that DCT Trade Journal cannot
do honestly offline today; the design must not imply them.

## 13. Sources

Trading journals
- TradeZella Reports 2.0 redesign case study — https://yanakovalova.com/projects/tradezella
- TradeZella UX revamp case study — https://www.marsadghaznavi.com/tradezella-case-study
- TradeZella review (dashboard, calendar, Zella Score) — https://www.tradernotion.com/trading-journals/tradezella
- TraderSync trading journal (calendar, tags, reports, what-if) — https://tradersync.com/trading-journal/
- TraderSync home — https://tradersync.com/
- Edgewonk changelog (table redesign, Cmd+K, calendar return %) — https://edgewonk.com/changelog
- Edgewonk analysis (Tiltmeter, dashboard cards with deltas) — https://www.LuxAlgo.com/blog/edgewonk-journal-tool-analysis/
- Edgewonk review (dark-mode-first, widget layout) — https://www.tradernotion.com/trading-journals/edgewonk
- Tradervue review (utilitarian UI, calendar drill-down) — https://www.tradernotion.com/trading-journals/tradervue
- Tradervue review 2026 (five core reports, dated UI) — https://tradingjournal.com/review/tradervue
- TradesViz free journal (calendar cell contents, grouped tables, spec table, pricing cards) — https://www.tradesviz.com/free-trading-journal/
- TradesViz getting-started guide (dashboard, custom widgets) — https://www.tradesviz.com/blog/getting-started-with-tradesviz/
- Journalytix (Day Overview, Profit Seeker cross-filter, what-if rules) — https://www.jigsawtrading.com/journalytix-institutional-grade-trade-analytics/
- Journalytix overview (P&L calendar, journaling at fill) — https://help.earn2trade.com/en/articles/2825357-what-is-journalytix

Fintech / SaaS dashboard polish
- Linear app design spec (tokens, sidebar, type, radius, motion) — https://github.com/donovinsims/agent-ui/blob/HEAD/src/imports/linear-app-DESIGN.md
- SaaS dashboard examples: Linear restraint, Stripe tables/sparklines, KPI hierarchy, empty states — https://adminlte.io/blog/saas-dashboard-design-examples/
- Dashboard best practices: KPI row, grid/gutters, delta semantics, chart choice, skeletons/empty states, dark-mode tokens — https://agenticds.dev/blog/dashboard-design-best-practices
- Stripe UI patterns (hero metric card, gradient, table rows) — https://empire-ui.com/blog/stripe-inspired-ui-patterns
- SaaS landing patterns: real UI hero, logo bar, ICP pricing tiers — https://www.designkey.studio/post/saas-website-design-patterns-that-convert-2026
- SaaS website examples: hero/CTA/social-proof/pricing anatomy — https://reverbico.com/blog/saas-website-examples/

*Note: competitor prices/features change frequently and several review
sources disagree on current TradeZella/TraderSync pricing; nothing in the
recommendations depends on a competitor price. Patterns were taken from
product pages and designer case studies where possible, reviews second.*

---

## 14. Addendum (2026-12-28) — Apple-feel refinement

Dawood asked for Apple inspiration specifically ("mujhay apple ka feel bara
pasand hay — iPhone, Apple website, apps say inspiration lena"). This is a
**refinement pass on top of the v1.1.0 redesign, not another rebuild**:
brand (dark navy + one blue accent), layout and functionality unchanged.

### What Apple actually does (HIG + apple.com + iOS apps)

- **Clarity / deference / depth** — the HIG's three pillars. Content is the
  focus; chrome recedes into translucent *materials*; layers and motion
  convey hierarchy. UI never competes with the numbers.
- **SF typography hierarchy** — large titles with tight tracking
  (−0.02…−0.04em at display sizes), weight used sparingly (600–700, not
  800+), body ~17px, leading tight on headlines and looser on body.
  Hierarchy comes from size + weight + spacing as a set.
- **Materials** — frosted glass bars/sheets: `blur(20px+) saturate(~190%)`
  over content that scrolls underneath; heavier material = higher layer;
  hairline separators and scroll-edge fades instead of hard dividers.
- **Continuous corners + soft depth** — larger radii (20–28px on big
  surfaces), multi-layer diffused shadows, a faint top-edge highlight;
  never harsh black drop shadows.
- **Calm spring motion** — ease-out/spring curves
  (`cubic-bezier(.32,.72,0,1)` family), ~300–500ms, everything settles
  rather than snaps; press feedback is a quick scale-down (~0.96) that
  feels haptic; `prefers-reduced-motion` respected.
- **44pt touch targets**, pill CTAs on marketing pages, iOS-style
  segmented controls, grouped inset lists/cards.
- **apple.com storytelling** — one huge tight headline, one calm sub-line,
  the product visual center stage, then scroll sections each with big type
  and generous whitespace; restraint is the luxury signal. One accent
  colour; everything else neutral.

### Adopted in DCT Trade Journal (v1.1.0 refinement)

| Apple pattern | Where it landed |
|---|---|
| SF-first font stack | `-apple-system, "SF Pro Display/Text"` first in both CSS files (real SF on Apple devices, Inter/Segoe elsewhere, still offline) |
| Large tight headlines | Landing hero up to 80px/700/−0.038em, section heads 52px, final CTA 56px; app view title 21px, dashboard hero 34px |
| Generous whitespace | Landing sections 104→128px, hero 112px top, wider wrap; app view padding 28px |
| Frosted materials | Landing header + footer, app sidebar + topbar + modal + toast: blur 20–24px, saturate 1.8–1.9, translucent navy, material hairlines |
| Continuous corners | Radius system 20/14/10px (was 16/12/8); browser preview 22px, phone 44px, final CTA 28px, modal 24px |
| Soft layered shadows | 2–3 layer diffused shadows + inset top highlight on cards/KPIs/mocks |
| Spring motion + press scale | `--spring`/`--spring-soft` tokens; buttons/nav/chips/segmented scale to ~0.96 on `:active`; view/modal/toast/hero stage-in springs |
| Pill CTAs + 44px targets | Landing buttons fully pill, min-height 44px; app buttons 40px |
| Big calm numbers | KPI values 30px/700, stat values 44px, period/hero-row numbers 32px — tabular-nums kept |
| Product center stage | Hero preview gets stage-in motion, bigger radius/shadow; phone overlap kept |

### Rejected / not copied

- **Light theme / white surfaces** — DCT stays dark navy (brand + trading
  context); Apple *feel* is hierarchy/materials/motion, not whiteness.
- **Liquid Glass refraction** (2025) — not honestly reproducible in
  offline vanilla CSS; frosted material is the faithful equivalent.
- **SF font files / CDN** — licensing + offline rule; system stack only.
- **Scroll-jacking / pinned product animations** — apple.com does it, but
  it fights usability and reduced-motion; calm stage-in instead.
- **Fake social proof / pricing theatre** — still rejected (§9).

### Variant screenshots rule

Every design variant/version now saves its previews in
[`docs/variants/`](variants/README.md) **before release**, so variants can
be compared side by side. See that folder's index.
