# TradePulse — Versioning & Release Process

Beautiful version control: every release is tagged, documented, and built automatically.

## Semantic Versioning (MAJOR.MINOR.PATCH)

TradePulse versions look like `v1.0.1` (git tag) / `1.0.1` (`package.json`).

| Bump | When | Examples |
|---|---|---|
| **PATCH** `1.0.x` | Bug fixes, polish, docs, branding tweaks — no new features | Icon refresh, README guide, formula edge-case fix |
| **MINOR** `1.x.0` | New features, backwards compatible | Database sync goes live, calendar heatmap, new calculator tab |
| **MAJOR** `x.0.0` | Breaking changes (data format, removed features, new app identity) | Storage format v2 with migration |

Rules:
- The version lives in **one place of truth**: `package.json` → `"version"`.
  The same number is shown in the app sidebar, Settings → About, the landing footer
  and the README badge. Bump them together, always.
- Every user-visible change gets a `CHANGELOG.md` entry under **Unreleased** as it lands;
  at release time that section becomes the new version with a date.
- Never reuse or move a published tag. A mistake gets a new patch release, not a rewrite.
- Local-storage / data-format changes must keep old data readable (or ship a migration)
  and be called out in the changelog.

## Release process (tag → everything builds itself)

1. Finish the work on `main`; run `npm test` (calculation engine) — must be green.
2. Bump `package.json` version + the four display spots (sidebar, About card,
   landing footer, README badge) and move the CHANGELOG **Unreleased** notes into a
   dated section for the new version. Add a row to the README version-history table.
3. Commit: `vX.Y.Z: <one-line summary>` — e.g.
   `v1.0.1: TradePulse name + icon everywhere, README guide, changelog`.
4. Tag and publish the GitHub Release:
   - Tag: `vX.Y.Z` on `main`
   - Title: `TradePulse vX.Y.Z — <short theme>` (e.g. `TradePulse v1.0.1 — One name, one icon`)
   - Notes: copy the CHANGELOG section for this version; mention download buttons
     (Windows installer + portable, Android APK, web app link).
5. Automation does the rest — publishing the release (or pushing the `v*` tag) triggers:
   - **Build TradePulse for Windows** (`.github/workflows/build.yml`) — NSIS installer +
     portable `.exe` named `TradePulse-<version>-x64.exe`, attached to the Release.
   - **Build TradePulse Android APK** (`.github/workflows/build-apk.yml`) — APK attached
     to the Release (debug-signed until the release keystore is added).
   - **GitHub Pages** serves the landing site + web app from `main` root automatically.
6. Verify: release page shows both downloads, Pages site loads, web app shows the new
   version in the sidebar/About, README badge matches.

Both workflows can also be run manually (**Actions → workflow → Run workflow**) to test
a build without cutting a release.

## Packages

Like the portfolio repo, each release's downloadable files live on the GitHub Release.
If a GitHub Packages mirror is wanted later, publish the web bundle as
`@dawood-me/tradepulse` from the same tag — same version number, no extra bookkeeping.

## Version history

See [CHANGELOG.md](../CHANGELOG.md) for full details per version.

| Version | Date | Theme |
|---|---|---|
| v1.0.1 | 2026-12-28 | TradePulse name + one icon everywhere, README guide, changelog |
| v1.0.0 | 2026-12-28 | First polished release — journal + calculator, web/Windows/Android, database layer |
