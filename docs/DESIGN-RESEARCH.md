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

---

## 15. Round 2 (2026-12-28) — v1.1.0 perfection pass for v1.2.0

> Round 1 (§1–§14) set the identity: dark navy, one blue accent, Apple feel,
> calendar/equity/R-analytics, guardrails, checklist, playbook/tag analytics,
> MT4/MT5 import. Round 2 asks a harder question: **where does shipped
> v1.1.0 still lose to TradeZella / TraderSync / Edgewonk / Tradervue and to
> Apple HIG / Apple apps, and what is honestly fixable in v1.2.0 without
> breaking the offline architecture?**
>
> Hard constraints, unchanged and non-negotiable for every verdict below:
> **100% offline / local-first, one codebase (web PWA + Windows Electron +
> Android Capacitor), no broker sync, no tick/candle replay, no AI cloud,
> no CDN fonts/libraries, no invented social proof.** Dawood loves the
> Apple feel, so Apple is the polish bar; the journals are the analytics
> bar. Anything that needs market data, broker credentials, a server, or a
> metered AI model is **Reject** for v1.2.0 — however good it looks in a
> competitor screenshot. The design must never imply a capability DCT
> does not have. That is the anti-slop rule.

### 15.1 Verdict in one paragraph

v1.1.0 already covers the *core journal loop* the four competitors share —
log, calendar heatmap, equity curve, win rate / profit factor / expectancy,
R-multiples, weekday/hour breakdowns, setup (playbook) and tag analytics,
psychology tags, daily review, CSV/MT4/MT5 import, JSON backup. It does
**not** yet match them on three things that are all buildable offline:
(1) *interpretation* — competitors turn the same numbers into ranked,
plain-language findings (TradeZella/Zella AI and TraderSync/Cypher by cloud
AI, Edgewonk Edge Finder by scheduled scan, Tradervue by deep static
reports); DCT v1.1.0 mostly shows charts and leaves the reading to the
user. (2) *Behaviour over time* — Edgewonk's Tiltmeter/efficiency and
TraderSync's plan-rule grading make discipline a time series, not a single
score; DCT has a discipline score + guardrail banners but no tilt/risk
trajectory. (3) *Finish* — Apple-grade targets, safe areas, contrast,
sticky headers, numeric alignment and focus/ARIA are exactly where a
web/Electron/Capacitor app betrays itself as "a website in a wrapper"
next to Apple Stocks/Health. v1.2.0 therefore adopts a **deterministic
insights engine, a tilt/risk meter, an onboarding checklist, and a
data-safety/backup-health surface**, plus a systematic Apple/HIG finish
pass — and explicitly rejects broker sync, replay, and cloud AI.

### 15.2 Head-to-head: DCT v1.1.0 vs the four journals

| Dimension | TradeZella | TraderSync | Edgewonk | Tradervue | DCT v1.1.0 today | Round-2 gap |
|---|---|---|---|---|---|---|
| Capture | 500+ broker/prop auto-sync; CSV fallback | 190+ auto-sync, 700+ import; fills grouped with fees | 200+ CSV templates, MT4/MT5 auto-sync | 80+ broker auto-import | Manual + CSV + MT4/MT5 statement import; screenshots | **Accepted gap.** No broker sync offline — make import/manual faster and safer instead of faking sync |
| Reports | "300+ reports": expectancy by setup/hour/weekday/instrument, MFE/MAE, running P&L + drawdown | Reports by time/setup/symbol/side/account; Evaluator, What-If, Rolling Exit, MFE/MAE | 50+ stats, Chart Lab, custom stat slots, Sharpe/Sortino | 100+ reports; five core (win/loss, expectancy, cumulative P&L/drawdown); Compare cohorts | Equity, calendar, R-distribution, weekday/hour, playbook, tags, period reports, streaks, max DD | Depth is enough; **ranking + interpretation** is missing. More charts ≠ better |
| Interpretation | Zella AI: NL questions, auto-tagging, session review, weekly/monthly AI reports (metered credits) | Cypher AI coach: voice/chat, every number traced to trades, plan rules graded | Edge Finder: scheduled scan, "total edge leak", most expensive mistakes, best times | No AI; exit efficiency / best-exit P&L (Gold), drawdown-period reports | One insight line (strongest market/mindset); tag table worst-first | **Biggest adoptable gap.** Deterministic, local, traceable insights — same job, no cloud, no credits |
| Psychology | Playbooks, habits reports | Mistake/emotion tags drive reports; plan-rule adherence | **Tiltmeter** (discipline streaks overlaid on equity), mental tags, efficiency %, session report cards, missed trades | Tagging/filtering only | Emotion tag + 1–5 execution, 5-tick checklist, discipline score, guardrails | Score exists, **trajectory + cost** do not. Tilt/risk meter closes this |
| Replay / backtest | Tick replay (1s), manual bar-by-bar + AI backtests on 11+ years data | Market Replay tick-by-tick, AI backtester | Performance simulator | Entry/exit markers on price charts | None (calculator + growth tools instead) | **Reject.** Needs market data; offline DCT cannot do it honestly |
| What-if | Via AI/backtest | What-If Simulator: skip a trade type, real vs what-if curves, skipped trades marked | Edge Finder: result had rules been followed | Exit analysis: move last exit within time/risk window → best-exit P&L + efficiency | Growth/drawdown-recovery calculators only | **Adopt the journal-data subset:** rule what-ifs on own history (daily stop, stop after N losers, skip a tag/setup). No price data needed |
| Mobile | Web + app; dense analytics | iPhone/Android app | Browser-based, desktop-first, cramped on phones | Web-only, no mobile app | PWA + Android APK + Windows, one UI | DCT's structural advantage — **only if** touch/safe-area/table-card finish is Apple-grade |
| Trust / data | Cloud, paid, no free plan, AI metered | Cloud, paid tiers, AI credits | Cloud, one annual plan | Cloud, free/Silver/Gold | **100% local, free, offline, JSON backup** | DCT's differentiator. v1.2.0 must make data-safety *visible* (backup health), not just true |

Reading note: competitor prices/plan splits disagree across review sources
and change often; no verdict below depends on a price. Feature claims are
taken from product/help pages first, reviews second (sources §15.9).

### 15.3 Apple HIG + Apple apps audit (the polish bar)

Dawood's Apple-feel direction (§14) got typography, materials, corners and
motion right. Round 2 audits the *measurable* HIG floor v1.1.0 has not yet
systematically met, using Apple Stocks as the finance-app reference:
watchlist rows with sparkline + price + change at a glance, tap → interactive
chart with range control and scrub-to-value, details as quiet label/value
rows below, restraint over customisation, and accessibility features
(VoiceOver, Larger Text, Differentiate Without Colour Alone, Sufficient
Contrast) treated as product features, not compliance afterthoughts.

| HIG / Apple-app expectation | What it means concretely | v1.1.0 risk | v1.2.0 fix (planned) |
|---|---|---|---|
| Hit region ≥ **44×44pt** (Buttons HIG), spacing so controls are distinguishable | Icon buttons, chips, calendar cells, table row actions, segmented options all ≥44px tall/wide on touch; visual glyph may be smaller, hit area may not | §14 set 44px landing CTAs / 40px app buttons; small icon/chip/calendar targets likely remain | **44px targets everywhere interactive** (desktop may keep 40px visual height only if hit area is 44px); ≥8px between adjacent targets, more around destructive actions |
| Contrast: **4.5:1** text ≤17pt, **3:1** ≥18pt/bold (Accessibility HIG, WCAG AA) | Muted/faint text on navy, green/red P&L text, calendar wash text, placeholder text all measured, not eyeballed | `--muted`/`--faint` on `--panel`, translucent washes, small 11px labels are the usual failures | **Contrast pass with measured ratios**; raise faint/muted until AA; never colour-alone (sign/arrow/label with every green/red) |
| Safe areas: backgrounds bleed edge-to-edge, **interactive content stays inside** notch/home-indicator insets | `env(safe-area-inset-*)` on topbar, bottom nav/actions, modal/drawer, toast; never hardcode device insets | Fixed top/bottom chrome in PWA/APK can sit under notch/home indicator | **Safe-area padding** via `max(16px, env(safe-area-inset-bottom))` pattern on all fixed chrome, both platforms + landing |
| Larger text: support enlargement to **at least 200%**, minimum sizes respected | Layout reflows instead of clipping; rows/cards grow; no fixed-height text containers | Fixed KPI/card/table heights, truncating labels at browser zoom / Android font scale | Flexible heights, wrap-then-stack rules, test at 200% zoom; essential numbers never clipped |
| One prominent action per view; press state always; familiar icons + verb labels | One gradient/primary per screen, visible `:active` press feedback, icon+label where meaning is not universal | Gradient budget (§10) can leak; icon-only actions without labels | Enforce one-primary rule in review checklist; press-scale kept; `aria-label` + tooltip/title on every icon-only control |
| Clarity / deference / depth; chrome recedes, content leads (Stocks pattern) | Numbers and charts are the interface; bars/materials stay quiet; drill-down: summary → detail, scrub chart for exact value | Dashboard can still read as equal-weight cards (Round-1 §4 risk) | KPI hierarchy + insight-first order kept; chart scrub/tooltip exact values; label/value detail rows in trade drawer |
| Recover from mistakes; keep people informed (Design Principles) | Undo/confirm on destructive actions, clear feedback, data safety is visible | Delete-all / restore / import overwrite are high-stakes, low-feedback moments | **Data-safety surface**: backup age, last export, restore preview, confirmations naming exactly what will be replaced |

### 15.4 Gap list — adopt / reject with rationale

| # | Gap (source) | Verdict | Rationale — offline, Apple feel, no slop |
|---|---|---|---|
| 1 | Cloud AI coach / agents: Zella AI auto-tag + session review, Cypher voice coach (TradeZella, TraderSync) | **Reject cloud AI; Adopt deterministic insights engine** | Same user job — "tell me what my data says" — done locally with grouped statistics, minimum-sample guards and traceable numbers. No credits, no data leaving the device, no hallucinated advice, works in Electron/APK offline. Never label it "AI" |
| 2 | Edge Finder scheduled scan: edge leak, expensive mistakes, best times (Edgewonk) | **Adopt (deterministic form)** | Pure computation over journal fields DCT already stores (setup, tag, emotion, hour, weekday, checklist, R). Ranked findings with $ / R cost and sample size; suppress findings under sample thresholds |
| 3 | Tiltmeter + efficiency %: discipline streaks overlaid on equity (Edgewonk) | **Adopt as tilt/risk meter** | DCT already captures emotion, execution rating, checklist and guardrails; v1.2.0 turns them into a visible trajectory + current-state meter. Formula shown in UI — an unexplained score is slop (§4), a defined meter is not |
| 4 | Plan-rule grading: off-plan trades netted separately (TraderSync Cypher rules) | **Adopt (checklist form)** | Full-checklist vs broken-checklist P&L/R already computable; surface "rule breaks cost you $X" in insights. No NL rule parser needed |
| 5 | What-If Simulator on own trades: real vs rule-filtered curve (TraderSync); rules-followed result (Edgewonk) | **Adopt, scoped** | Daily-stop, stop-after-N-losers, skip-tag/setup/emotion filters over stored trades; both curves + skipped-trade count. Honest because it replays *decisions*, not prices. Label counterfactual clearly |
| 6 | Exit efficiency / best-exit P&L, MFE/MAE (Tradervue Gold, TraderSync, TradeZella) | **Reject for v1.2.0** | Needs intraday price path per trade. Estimating it from entry/exit/SL/TP would fabricate precision — a blunder, not a feature. Revisit only if user-entered MFE/MAE fields are added deliberately |
| 7 | Broker/prop auto-sync 80–500+ integrations (all four) | **Reject** | Requires credentials, servers, per-broker maintenance; breaks offline/local promise. Compensate: faster manual entry, robust CSV/MT4/MT5 import with preview + duplicate detection, import health report |
| 8 | Tick replay / market replay / bar-by-bar backtesting (TradeZella, TraderSync) | **Reject** | Needs licensed market data + storage; cannot ship honestly in an offline free app. Calculator + what-if-on-history is DCT's honest substitute |
| 9 | 100–300+ report catalogue (all four) | **Reject catalogue; Adopt ranked findings** | Report count is marketing; Tradervue proves correct math + speed beats decoration, TradeZella's own redesign proves unread analytics get ignored. DCT wins by surfacing the 3–5 findings that matter, each drillable to its trades |
| 10 | Compare cohorts side-by-side (Tradervue Compare) | **Adopt, later (P1)** | Winners vs losers / period vs period / setup vs setup from stored data; strong causal-review pattern. After insights engine, not before |
| 11 | Session report cards + missed-trade logging (Edgewonk) | **Adopt session card; Defer missed trades** | Daily Review already exists — add a compact session grade (P&L, discipline, guardrail proximity, one lesson). Missed trades need new capture UX; P2 |
| 12 | Onboarding: feature-dense first run (TradeZella pre-redesign failure; §8) | **Adopt onboarding checklist** | Apple-style progressive setup: balance → risk defaults → first trade or sample data → first backup. Checklist state persists, dismissible, never a coach-mark tour |
| 13 | Data-safety visibility (none of the four lead with it; Apple Design Principles demand it) | **Adopt backup-health surface** | Local-first is DCT's differentiator and its risk: no cloud copy exists. Show last-backup age, trade count, storage estimate, one-tap export; warn before destructive/restore actions with exact counts |
| 14 | Customisable widget dashboards (TradeZella/Edgewonk/TradesViz pattern, §2) | **Reject** | Persistence + empty-state burden, most users never rearrange. Fixed professional grid with correct hierarchy (§15.6) beats a builder |
| 15 | Gamified score as hero (Zella/Edge Score pattern, §4) | **Reject as hero; Adopt defined meters** | Tilt/risk + discipline shown with inputs and formula, in context — never a single unexplained number as the dashboard headline |
| 16 | Apple finish: 44px, safe-area, contrast, larger-text reflow (HIG) | **Adopt, systematic** | This is the difference between "Apple-inspired" and "Apple-feel". Measurable, testable, desktop+mobile (§15.5) |
| 17 | Table craft: sticky headers, right-aligned tabular numerics, `aria-sort`, focus not obscured (Stripe/Edgewonk + table a11y practice) | **Adopt** | Tables are the truth (§7); long trade lists must keep column meaning while scrolling, on desktop and as cards on mobile |
| 18 | Focus/ARIA completeness: visible `:focus-visible`, labels, live regions, modal focus trap + return | **Adopt** | Keyboard is a first-class input on Windows/web; VoiceOver/TalkBack on mobile. Invisible focus is a blunder, not a style choice |

### 15.5 Planned v1.2.0 adoptions — specification

**A. Deterministic insights engine (local, traceable, no "AI" label).**
Grouped statistics over stored trades only: by setup, tag, emotion, weekday,
hour, symbol, checklist adherence, guardrail proximity, streak position
(e.g. trades after a loss). Each insight = one plain sentence + the numbers
behind it + sample size + tap/click → filtered trade list (TraderSync's
"every number traces back to your trades", without the cloud). Guards:
minimum trades per group (default ≥5, ≥10 for headline ranking), effect
shown in $ and R where risk is known, period named ("last 90 days"),
dismissible, max 3–5 shown ranked by absolute cost/opportunity. No insight
may claim causation ("Tuesdays cost you…" is description; "stop trading
Tuesdays" is advice — show the data, let Dawood decide). Empty/small-sample
state says exactly how many more trades are needed. Unit-testable pure
functions, same engine on all surfaces.

**B. Tilt / risk meter.** Current-state meter from today's behaviour:
guardrail proximity (daily loss, max trades), checklist adherence today,
emotion/execution trend, loss-streak + time-since-loss, risk-% violations.
Three calm states (steady / caution / stop) with the contributing factors
listed — never a naked number. History strip (per-day tilt vs day P&L,
Edgewonk overlay idea at DCT scale) in Analytics. Colour is semantic and
paired with text label; amber/red reserved for genuine caution/stop, so the
meter does not cry wolf. Formula documented in-app ("How this is
calculated") — transparency is the anti-slop mechanism.

**C. Onboarding checklist.** First-run card, Apple-setup style: ① set name +
starting balance ② set risk defaults/guardrails ③ add first trade, import
CSV/MT4/MT5, or load labelled sample data ④ export first backup. Each step
deep-links to the real control, ticks itself when done, progress persists
locally, whole card dismissible and re-openable from Settings. Zero-trade
dashboard shows this instead of zero KPIs (§8). Sample data stays labelled
and one-click removable; it never mixes silently with real trades in
insights (excluded or clearly flagged).

**D. Data-safety / backup health.** Settings + dashboard-quiet indicator:
last backup date/age, trades/reviews counts, approximate local storage,
backup-health state (fresh / ageing / never) with one-tap JSON export.
Restore = preview first (counts, date range, what will be replaced) then
confirm; import = preview + duplicate detection + skipped-row report;
delete-all = typed/explicit confirm naming counts. This converts DCT's
local-first promise from a claim into a visible, checkable surface — the
honest counterpart to competitors' cloud sync.

**E. Apple/HIG finish pass (desktop + mobile, measurable).**
44px minimum hit targets; safe-area insets on all fixed chrome
(topbar/sidebar/footer/modal/drawer/toast, PWA + APK + landing);
contrast measured to 4.5:1 / 3:1 with muted/faint tokens raised as needed;
larger-text/200%-zoom reflow without clipping; sticky table headers with
opaque background + `scroll-margin-top` so focused rows are never hidden
under the header; numeric columns right-aligned with `tabular-nums`,
consistent decimals/currency, headers aligned to their column; focus/ARIA:
`:focus-visible` ring everywhere, `aria-label` on icon-only controls,
`aria-sort` on the one sorted column, polite live region for sort/filter/
insight changes, modal/drawer focus trap + Esc + focus return, chart
tooltips reachable by tap and keyboard where feasible. Reduced-motion and
differentiate-without-colour (sign/arrow/label) respected throughout.

### 15.6 Professional grid — desktop + mobile (no AI-slop layout)

- **One grid, one gutter:** 12-column mental grid, 16px gutter everywhere,
  content max-width ~1320px, page padding 24px desktop / 16px mobile
  (Round-1 §2, kept). Cards align to grid edges; no orphan widths, no
  per-page padding drift. Uneven gaps remain the fastest "unfinished" tell.
- **Order is meaning:** summary (KPI strip, ≤5, hero Net P&L) → insight/
  tilt state → trend (equity + drawdown) → breakdown (calendar, weekday/
  hour, playbook/tags) → detail (trades table). Same order every view;
  never grouped by chart type, never 8–14 equal tiles.
- **Desktop (≥1024px):** sidebar + topbar (frosted materials, §14), KPI
  strip 5-across, equity 8 cols + side list/calendar 4 cols, tables full
  width with sticky header and right-pinned Net P&L.
- **Tablet / small laptop (768–1023px):** KPI 3+2, chart full width, side
  list below; sidebar collapses before content squeezes.
- **Mobile (<768px):** single column, KPI 2-column grid (hero full width),
  calendar cells date + compact P&L, tables become cards (symbol+P&L top
  row, meta second, chips third — never a horizontally scrolling 7-column
  table), bottom actions inside safe area, 44px targets, one primary
  action reachable by thumb.
- **Blunder removal checklist (review every screen):** no emoji icons, no
  gradient text/borders, no glow on every card, no fake numbers/logos/
  testimonials, no "AI" wording for deterministic math, no unexplained
  scores, no `NaN%`/`+∞%`/empty-chart states, no truncated essential
  numbers, no colour-only meaning, no hover-only actions on touch, no
  horizontal page scroll at 320px, no landing claim the app cannot prove.

### 15.7 Sequencing + acceptance criteria for v1.2.0

1. **Finish first (E + grid):** targets, safe-area, contrast, sticky
   headers, numeric alignment, focus/ARIA — verified at 320px, 768px,
   1280px, 200% zoom, keyboard-only, reduced-motion.
2. **Trust surfaces (C + D):** onboarding checklist + backup health —
   verified from a true zero-data state and a restore-over-existing-data
   state.
3. **Interpretation (A + B):** insights engine + tilt/risk meter with
   sample guards and drill-down — verified against sample data with known
   expected findings, and against <5-trade data (must stay quiet).
4. **Variant screenshots** for v1.2.0 saved in `docs/variants/` before
   release (§14 rule), desktop + mobile, compared against v1.1.0.
5. Nothing in v1.2.0 may imply broker sync, replay, MFE/MAE, or cloud AI
   in UI copy, landing copy, or README. If it is not computed from stored
   journal data on-device, it is not claimed.

### 15.8 What v1.2.0 deliberately does not chase

Broker sync, tick replay, backtesting on market data, MFE/MAE/exit
efficiency, cloud AI agents, social/mentor spaces, widget builders, paid
tiers. Each is a competitor headline that requires data, servers, or
metering DCT does not have offline. Chasing them would produce exactly
the AI slop Dawood asked to remove: impressive surfaces over fabricated
or borrowed substance. DCT's honest edge remains: **free, local, offline,
Apple-feel, discipline-first — and now able to explain its own numbers.**

### 15.9 Round-2 sources (verbatim URLs)

Trading journals
- TradeZella review — broker auto-import, 300+ reports, replay, Zella AI, pricing change — https://www.quantum-algo.com/blog/guides/tradezella-review/
- TradeZella review — 500+ integrations, 300+ reports, replay, metered AI credits — https://desk.clarveo.app/blog/tradezella-review
- TradeZella features/pricing — auto-sync, Zella AI credits, tick replay, backtesting — https://optionsstack.com/tools/tradezella/
- TraderSync trading journal — Cypher AI coach, reports, What-If Simulator, MFE/MAE — https://tradersync.com/trading-journal/
- TraderSync home — auto-sync, Cypher, Market Replay, AI backtester — https://tradersync.com/
- TraderSync breakdown — capture → context → statistics → plan-checking chain — https://www.LuxAlgo.com/blog/tradersync-trade-journal-breakdown/
- Edgewonk trading psychology — Tiltmeter, mental tags, sessions, efficiency — https://edgewonk.com/trading-psychology
- Edgewonk analysis — Tiltmeter overlay, Edge Finder edge leak, mistake cost — https://www.LuxAlgo.com/blog/edgewonk-journal-tool-analysis/
- Edgewonk review — Tiltmeter dollar attribution, emotion analytics — https://besttradingjournal.com/reviews/edgewonk/
- Tradervue exit analysis (help) — best-exit P&L, efficiency methodology — https://help.tradervue.com/article/3428-exit-analysis
- Tradervue drawdown reports (help) — drawdown periods, R expectancy trend — https://help.tradervue.com/article/4092-drawdown-reports
- Tradervue review — 80+ broker imports, 100+ reports, MFE/MAE, web-only — https://traderhq.com/tradervue-review-trade-journaling-performance-analytics/

Apple HIG + Apple apps
- Apple HIG — Buttons (44×44pt hit region, one prominent action, press state) — https://developer.apple.com/design/human-interface-guidelines/buttons
- Apple HIG — Accessibility (200% text, 4.5:1 / 3:1 contrast, minimum sizes) — https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple HIG — Design principles (recover from mistakes, keep people informed, data safety) — https://developer.apple.com/design/human-interface-guidelines/design-principles#new_tab
- Apple Stocks app — watchlists, sparklines, interactive charts, accessibility features — https://apps.apple.com/gb/app/stocks/id1069512882/
- Apple Support — Check stocks on iPhone (watchlist → chart → details flow) — https://support.apple.com/en-au/guide/iphone/iph1ac0b1bc/18.0/ios/18.0

Table craft / accessibility practice
- Accessible high-contrast data tables — tabular-nums, right alignment, sticky headers, `aria-sort`, focus not obscured, mobile cards — https://mituakter.com/dispatches/accessible-high-contrast-data-tables-mobile
- Data table design patterns for dashboards — alignment, pinned headers, sort state — https://artofstyleframe.com/blog/data-table-design-patterns-dashboards/

*Round-2 note: competitor feature/pricing pages change frequently and
review sources disagree on current plan splits; no adopt/reject verdict
above depends on a competitor price or plan boundary — only on whether
the capability is honestly computable offline from DCT's own journal data.*

## 16. Ten-cycle maturity run (2026-12-28) — sharp yet smooth

> Dawood: design thora bachkana hai. Direction: mature, serious professional
> trading terminal — sharp precise grid/edges/tables, smooth Apple motion.
> Every cycle re-checks TradeZella / TraderSync / Edgewonk / Tradervue.

### Cycle 1/10 — v1.2.1: mature color and typography, single-source version

- **Competitor source:** Tradervue/Edgewonk restrained desk UI vs TradeZella saturated marketing palette (comparison round-up, daytradelab.com/best-trading-journals-for-day-trading-2026)
- **Gap found:** Bright blue gradients, glow and outline hero text read playful; version string was copied into 5 places (sidebar, About, landing footer, package.json, SW cache) so labels could drift stale
- **Adopted:** Desaturated steel-blue terminal palette, flatter surfaces, sharper 14/10/7px corners, glow removed, quieter KPI type; APP_VERSION in js/version.js now drives sidebar, Settings About and landing footer, with a test pinning it to package.json and the service-worker cache

### Cycle 2/10 — v1.2.2: table density and numeric precision

- **Competitor source:** Tradervue 100+ dense drill-down reports; TraderSync reports by setup/hour/mistake (alloynodes.com/blog/best-trade-journaling-software)
- **Gap found:** Tables used left-aligned numerals, tall rows and pill badges — hard to scan like a blotter; realised R was hidden in detail view only
- **Adopted:** Right-aligned tabular numeric columns, denser 8px rows with zebra hairlines, rectangular desk tags, smaller symbol marks, and a Result R column in every trades table

### Cycle 3/10 — v1.2.3: professional charts: nice ticks, flat steel line, peak marker

- **Competitor source:** TradeZella/TraderSync equity + drawdown reports; Tradervue drawdown periods (help.tradervue.com/article/4092-drawdown-reports)
- **Gap found:** Equity axis used raw min/max fractions, line had cyan gradient + glow, bars were gradient-filled — arcade look, unreadable axis values
- **Adopted:** niceTicks() round 1/2/5 axis steps (unit-tested), single 2px steel equity stroke with flat area fill, labelled peak marker, flat green/red bars, palette matched to cycle-1 terminal colors

### Cycle 4/10 — v1.2.4: dashboard hierarchy: numbers first, compact status hero

- **Competitor source:** TradeZella/TraderSync dashboards lead with P&L, win rate and profit factor widgets, not marketing hero (tjtrace.com/best-trading-journal-apps)
- **Gap found:** Full marketing hero pushed KPIs below the fold every visit; KPI order mixed money and behaviour cards randomly
- **Adopted:** Hero collapses to a compact greeting/status strip once trades exist (full hero only first-run), KPI grid reordered money-first (balance, PnL, win rate, profit factor, then goal/discipline/streak/drawdown) on a strict 4-column desk grid

### Cycle 5/10 — v1.2.5: trade form UX: grouped sections, symbol autocomplete, sticky actions

- **Competitor source:** Edgewonk structured trade entry (setup, execution, psychology blocks); TraderSync fast manual entry (daytradelab.com/best-trading-journals-for-day-trading-2026)
- **Gap found:** One undifferentiated 20-field grid; symbol typed blind every time; save button scrolled away; numeric fields opened full keyboard on mobile
- **Adopted:** Form grouped Trade / Execution / Review with section rules, symbol autocomplete from instruments + journaled symbols, decimal keypads on numeric inputs, sticky save bar

### Cycle 6/10 — v1.2.6: calculator UX: broker lot-step rounding and actual risk

- **Competitor source:** TraderSync/TradeZella position-size tools tied to plan limits; Edgewonk trade-management optimizer (alloynodes.com/blog/best-trade-journaling-software)
- **Gap found:** Calculator showed exact lot (e.g. 0.0333) that no broker accepts; rounding up silently would exceed planned risk; result panel scrolled away on long forms
- **Adopted:** lotSize() now rounds DOWN to the 0.01 broker step and reports actual risk + actual risk % (unit-tested, never above plan), UI highlights the tradable lot and warns below the 0.01 minimum, journal handoff uses the rounded lot, result card sticks while scrolling

### Cycle 7/10 — v1.2.7: analytics depth: payoff, recovery factor, underwater, hold time

- **Competitor source:** Tradervue drawdown reports + R expectancy; Edgewonk efficiency analysis (help.tradervue.com/article/4092-drawdown-reports)
- **Gap found:** Analytics showed totals but not risk-adjusted quality: no payoff ratio, no recovery factor, no drawdown duration, no holding-time read
- **Adopted:** performanceRatios() pure function (unit-tested) + four KPI cards on Analytics: payoff ratio, recovery factor, longest underwater stretch, average hold time — nulls shown as em-dash where data cannot support the number

### Cycle 8/10 — v1.2.8: mobile bottom tab bar and toolbar fit

- **Competitor source:** Apple HIG tab bars; TradeZella/TraderSync mobile apps lead with bottom navigation (developer.apple.com/design/human-interface-guidelines)
- **Gap found:** Mobile navigation hid behind a hamburger — two taps to every screen, unlike every competitor app and Apple convention
- **Adopted:** Frosted bottom tab bar (6 destinations, safe-area aware, 49pt targets, active state synced with sidebar), content/toast padding clears it, journal toolbar wraps cleanly on narrow screens

### Cycle 9/10 — v1.2.9: landing page mature: terminal palette, sharp CTAs, restrained type

- **Competitor source:** Edgewonk/Tradervue serious product pages vs TradeZella high-saturation marketing (setupbook.io/comparison)
- **Gap found:** Landing still used bright blue gradient, pill CTAs, 80px hero and outline text — a different, younger product than the app after cycles 1-8
- **Adopted:** Landing tokens aligned to the cycle-1 steel terminal palette, 10px sharp CTAs, solid hero word, tighter type scale and section rhythm, glow shadows removed; frosted header and Apple spring motion kept

### Cycle 10/10 — v1.3.0: final polish: accessibility, performance, email correction

- **Competitor source:** Apple HIG accessibility (focus, contrast, forced colors); competitor apps keep modal focus trapped and resize cheap (developer.apple.com/design/human-interface-guidelines/accessibility)
- **Gap found:** Confirm modal had no dialog semantics or focus management; window resize re-rendered the whole view per event; an interim contact-email change was wrong for the journal (new address is portfolio-only)
- **Adopted:** Modal is an alertdialog with initial focus on Cancel and focus restored on close, resize re-render debounced 160ms, stronger focus ring, prefers-contrast and forced-colors support; journal contact email reverted to reach.dawoodtariq@gmail.com everywhere (landing + README, 3 occurrences) and interim changelog/research claims corrected
