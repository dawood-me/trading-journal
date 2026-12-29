# DCT Trade Journal v1.3.1 — Session bar redesign

Manual Start, as always — the timer never auto-starts.

## Fixed
- Session bar redesigned compact and premium: slim pill
  `[● SESSION 00:00:00 | Start]` instead of the oversized oval with
  "today 00:00:00" crammed inside after the Start button.
- Today's total moved out of the pill: small muted text under the clock
  (`Mon, 29 Dec 2026 · today 00:00:00`), clock block aligned to pill height.
- Running state is unmistakable: green dot blinks and the session time
  glows softly while the timer runs.
- Topbar alignment fixed at desktop and smaller widths (date/label/clock
  step aside gracefully; mobile padding no longer overridden).
- While running, elapsed time saves every 15 seconds, on pause, and when
  the app hides/closes — no double counting. Reopening shows today's
  saved total under the clock, ready to continue with Start.

## Downloads
- Windows portable: `DCT-Trade-Journal-1.3.1-x64.exe` (attach when built)
- Web app / PWA and Android APK from the same codebase.

DCT Trade Journal by DevServices — Dawood Tariq.
Plan the trade. Size the position. Log the result. Review the lesson.
