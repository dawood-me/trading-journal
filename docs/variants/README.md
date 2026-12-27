# Design Variants Archive — DCT Trade Journal

Har variant/version ka screenshot yahan save hota hai, taake different
variants side-by-side daikhay ja saken aur compare kiya ja sakay ke design
kahan say kahan gaya.

## Rule (standing)

**Every future variant/version saves its screenshots here BEFORE release.**
For each new version `vX.Y.Z`:

1. Create `docs/variants/vX.Y.Z/`.
2. Save at minimum: `preview-dashboard.png`, `preview-calculator.png`,
   `banner.png`, `icon.png` (real screenshots when possible; generated
   preview panels in the same style when not — label them honestly).
3. Add a row to the index table below (version, date, name/logo, design
   notes, thumbnails).
4. Commit the archive in the same release commit as the design change.
   Never overwrite an older version's folder — variants are history.

## Index

| Version | Date | Name / logo | Design notes | Previews |
|---|---|---|---|---|
| [v1.3.0](v1.3.0/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 10/10: final polish: accessibility, performance, email correction. | [![Panel v1.3.0](v1.3.0/preview-panel.png)](v1.3.0/preview-panel.png) |
| [v1.2.9](v1.2.9/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 9/10: landing page mature: terminal palette, sharp CTAs, restrained type. | [![Panel v1.2.9](v1.2.9/preview-panel.png)](v1.2.9/preview-panel.png) |
| [v1.2.8](v1.2.8/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 8/10: mobile bottom tab bar and toolbar fit. | [![Panel v1.2.8](v1.2.8/preview-panel.png)](v1.2.8/preview-panel.png) |
| [v1.2.7](v1.2.7/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 7/10: analytics depth: payoff, recovery factor, underwater, hold time. | [![Panel v1.2.7](v1.2.7/preview-panel.png)](v1.2.7/preview-panel.png) |
| [v1.2.6](v1.2.6/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 6/10: calculator UX: broker lot-step rounding and actual risk. | [![Panel v1.2.6](v1.2.6/preview-panel.png)](v1.2.6/preview-panel.png) |
| [v1.2.5](v1.2.5/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 5/10: trade form UX: grouped sections, symbol autocomplete, sticky actions. | [![Panel v1.2.5](v1.2.5/preview-panel.png)](v1.2.5/preview-panel.png) |
| [v1.2.4](v1.2.4/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 4/10: dashboard hierarchy: numbers first, compact status hero. | [![Panel v1.2.4](v1.2.4/preview-panel.png)](v1.2.4/preview-panel.png) |
| [v1.2.3](v1.2.3/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 3/10: professional charts: nice ticks, flat steel line, peak marker. | [![Panel v1.2.3](v1.2.3/preview-panel.png)](v1.2.3/preview-panel.png) |
| [v1.2.2](v1.2.2/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 2/10: table density and numeric precision. | [![Panel v1.2.2](v1.2.2/preview-panel.png)](v1.2.2/preview-panel.png) |
| [v1.2.1](v1.2.1/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Cycle 1/10: mature color and typography, single-source version. | [![Panel v1.2.1](v1.2.1/preview-panel.png)](v1.2.1/preview-panel.png) |
| [v1.2.0](v1.2.0/) | 2026-12-28 | **DCT Trade Journal** — same D monogram | Perfection pass: tilt meter, insights, onboarding, data safety, professional grid, AA contrast, 44pt targets, safe-area. | [![Dashboard v1.2.0](v1.2.0/preview-dashboard.png)](v1.2.0/preview-dashboard.png) [![Calculator v1.2.0](v1.2.0/preview-calculator.png)](v1.2.0/preview-calculator.png) |
| [v1.1.0](v1.1.0/) | 2026-12-28 | **DCT Trade Journal** — geometric D monogram + pulse line, dark navy | Research-driven redesign (TradeZella/TraderSync/Edgewonk + Linear/Stripe) **+ Apple-feel refinement**: SF-first type, huge tight headlines, frosted-glass header/sidebar/topbar, continuous corners, soft layered shadows, spring motion, press-scale feedback, pill CTAs. Calendar heatmap, guardrails, checklist/discipline, playbook/R analytics. | [![Dashboard v1.1.0](v1.1.0/preview-dashboard.png)](v1.1.0/preview-dashboard.png) [![Calculator v1.1.0](v1.1.0/preview-calculator.png)](v1.1.0/preview-calculator.png) [![Banner v1.1.0](v1.1.0/banner.png)](v1.1.0/banner.png) |
| [v1.0.1](v1.0.1/) | 2026-12-28 | **TradePulse** — candlesticks + pulse on dark navy | One name + one icon in every size, favicon, social banner, README preview panels, beautiful README guide, CHANGELOG + versioning. Design: DevServices CTA dark-blue theme, curves/glow. | [![Dashboard v1.0.1](v1.0.1/preview-dashboard.png)](v1.0.1/preview-dashboard.png) [![Calculator v1.0.1](v1.0.1/preview-calculator.png)](v1.0.1/preview-calculator.png) [![Banner v1.0.1](v1.0.1/banner.png)](v1.0.1/banner.png) |
| [v1.0.0](v1.0.0/) | 2026-12-28 | **Trading Journal** — candlesticks + trend line on bright blue | First polished release: Bloomberg journal prototype + Python calculator v5.0 merged into one app, DevServices CTA theme. No preview panels/banner were generated for this version — archive card + icons only, extracted from git history (`5f5ad7e`). | [![Variant card v1.0.0](v1.0.0/variant-card.png)](v1.0.0/variant-card.png) |

## Contents per folder

- **v1.1.0/** — `preview-dashboard.png`, `preview-calculator.png`
  (regenerated for the Apple-feel pass; same files as `assets/`),
  `banner.png`, `icon.png`
- **v1.0.1/** — `preview-dashboard.png`, `preview-calculator.png`,
  `banner.png`, `icon.png` (extracted from git history `56c0903`)
- **v1.0.0/** — `variant-card.png` (archive card, honestly labelled),
  `icon.png`, `icon-512.png` (extracted from git history `5f5ad7e`)

Design research behind each step: [../DESIGN-RESEARCH.md](../DESIGN-RESEARCH.md)
(§14 = Apple-feel addendum). Version rules: [../VERSIONING.md](../VERSIONING.md).
