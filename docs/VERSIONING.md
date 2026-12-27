# DCT Trade Journal — Versioning & Release Process

Beautiful version control: every release is tagged, documented, and built automatically.
`main` stays stable and release-tagged only — one bug can never ruin everything,
because no work lands on `main` directly.

## Semantic Versioning (MAJOR.MINOR.PATCH)

DCT Trade Journal versions look like `v1.1.0` (git tag) / `1.1.0` (`package.json`).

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

## Branching strategy (main stays stable)

```
main       ●───────────────●──────────────────●─────  stable, tagged releases only
            \             / \                /
             \   release /   \    hotfix    /
develop       ●──●──●──●─●    ●──●──●──●──●─●        integration: next release
               \    /    \    /
feature/*       ●──●      ●──●    fix/*              one branch per change
```

| Branch | Purpose | Rules |
|---|---|---|
| **`main`** | Stable, production. GitHub Pages deploys the landing site + web app from here; every commit on it is a tagged release. | **No direct commits, ever.** Only release merges from `develop` and `hotfix/*` merges land here. If `main` is green, the live site and the latest downloads are good. |
| **`develop`** | Integration branch — the next release being assembled. | Features/fixes merge in via PR after tests pass. May be ahead of `main`; never deployed directly. |
| **`feature/<name>`** | One new feature, branched off `develop`. | e.g. `feature/database-sync`, `feature/calendar-heatmap`. PR into `develop` when done + tests green; delete after merge. |
| **`fix/<name>`** | One bug fix, branched off `develop`. | e.g. `fix/lot-size-rounding`. Same PR rule as features. |
| **`hotfix/<name>`** | Urgent fix for a bug in the live release, branched off `main`. | Merge to `main` (patch tag, e.g. `v1.0.2`) **and back-merge to `develop`** so the fix isn't lost in the next release. |

Why: a broken experiment or a bad bug lives and dies on its own branch. `main`
only ever receives code that was reviewed, tested on `develop`, and released on
purpose — so the website, web app, Windows exe and APK always come from a known-good state.

Day-to-day flow:

```bash
git checkout develop && git pull
git checkout -b feature/database-sync   # or fix/<name>
# ... work, commit, npm test must pass ...
# open PR: feature/database-sync -> develop, merge, delete branch
```

## Release process (tag → everything builds itself)

1. Finish the work on `develop` (merged from `feature/*` / `fix/*` PRs);
   run `npm test` (calculation engine) — must be green.
   Open a **release PR `develop` → `main`** and merge it.
2. Bump `package.json` version + the four display spots (sidebar, About card,
   landing footer, README badge) and move the CHANGELOG **Unreleased** notes into a
   dated section for the new version. Add a row to the README version-history table.
3. The release merge commit on `main` is titled `vX.Y.Z: <one-line summary>` — e.g.
   `v1.1.0: DCT Trade Journal rename + new logo, design overhaul, guardrails`.
   (Version bump + changelog edits happen on `develop` before the release PR,
   so `main` receives them already finished.)
4. Tag and publish the GitHub Release:
   - Tag: `vX.Y.Z` on `main`
   - Title: `DCT Trade Journal vX.Y.Z — <short theme>` (e.g. `DCT Trade Journal v1.1.0 — New name, new logo, deeper analytics`)
   - Notes: copy the CHANGELOG section for this version; mention download buttons
     (Windows installer + portable, Android APK, web app link).
5. Automation does the rest — publishing the release (or pushing the `v*` tag) triggers:
   - **Build DCT Trade Journal for Windows** (`.github/workflows/build.yml`) — NSIS installer +
     portable `.exe` named `DCT-Trade-Journal-<version>-x64.exe`, attached to the Release.
   - **Build DCT Trade Journal Android APK** (`.github/workflows/build-apk.yml`) — APK attached
     to the Release (debug-signed until the release keystore is added).
   - **GitHub Pages** serves the landing site + web app from `main` root automatically.
6. Verify: release page shows both downloads, Pages site loads, web app shows the new
   version in the sidebar/About, README badge matches.

Both workflows can also be run manually (**Actions → workflow → Run workflow**) to test
a build without cutting a release.

## Packages

Like the portfolio repo, each release's downloadable files live on the GitHub Release.
If a GitHub Packages mirror is wanted later, publish the web bundle as
`@dawood-me/dct-trade-journal` from the same tag — same version number, no extra bookkeeping.

## Version history

See [CHANGELOG.md](../CHANGELOG.md) for full details per version.

| Version | Date | Theme |
|---|---|---|
| v1.1.0 | 2026-12-28 | Renamed to DCT Trade Journal + new logo, design overhaul, guardrails/checklist/discipline, deeper analytics, MT4/MT5 import |
| v1.0.1 | 2026-12-28 | One name + one icon everywhere, README guide, changelog |
| v1.0.0 | 2026-12-28 | First polished release — journal + calculator, web/Windows/Android, database layer |
