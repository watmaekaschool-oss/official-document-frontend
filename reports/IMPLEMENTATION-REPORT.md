# WMK Saraban — PHASE 04 Implementation Report

Date: 2026-12-16
Source: `WMK-Saraban-v4.0.8-Production-Update-2.zip`
Approved scope: Pearl White & Vivid Red UI replacement with Backend preservation.

## Delivered changes
- Replaced the username-only Login presentation with a responsive split-panel interface.
- Rebuilt the Dashboard application shell with a pearl navigation rail, topbar, summary cards, toolbar, and document workspace.
- Replaced the public GitHub Pages landing page visual design.
- Added `github/assets/css/08-pearl-red.css` as the final theme layer and renamed `02-layout-aurora.css` to `02-layout-support.css`; removed the unused Aurora login CSS block.
- Updated core display tokens and SVG iconography in the primary navigation, document actions, settings navigation, work links, and notification controls.
- Preserved existing behavior-critical DOM IDs/data attributes, frontend module order, lazy PDF loading, and literal RPC calls.
- Updated the Apps Script cache-busting release token to `wmk-v4-0-8-pearl-red-1`.
- Updated installation notes, changelog, release validation report, tests, and source manifest.

## Protected systems
- Google Apps Script business logic: unchanged except the frontend cache-busting suffix in `10-WebApp.gs`.
- RPC contract: no baseline literal `gasCall()` names removed; current 32 literal names match backend declarations.
- Google Sheets schema, Drive IDs, Telegram credentials, Script Properties, user roles, and session structure: not changed.
- No dependencies installed. No Production deployment performed.

## Verification evidence
- `node --test tests/*.test.cjs`: 25 passed, 0 failed.
- Frontend JavaScript: 9/9 `node --check` passed.
- Apps Script `.gs`: 11/11 Node syntax parsing passed (not a Google Apps Script runtime test).
- `appsscript.json`: valid JSON.
- RPC check: 32/32 current literal calls matched backend declarations; no baseline literal calls removed.
- `git diff --check`: clean.
- WeasyPrint static renders: public landing, login layout, and dashboard layout rendered.

## Not verified
- Interactive Chromium browser validation was blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`).
- Live Apps Script, Google Sheets, Google Drive, Telegram delivery, real sessions for all five roles, and Production deployment were not tested.
- Username-only authentication remains an existing security risk identified in the audit and was not changed in this UI-only release.

## Release boundary
This is a source-only release archive. It is not deployed and must be validated in a staging Apps Script deployment before Production use.

## 4.0.8 — Login, Session, Stamping & Performance enhancement

- Login now presents a selectable directory of active supported users, sorted by display name from `Users` column C. Duplicate names include the username as a secondary label; the existing username-only `wmkLoginStep` RPC is unchanged.
- Added the actual supplied Watmaeka crest as a separate asset and a paired student wai illustration as a separate transparent PNG asset.
- The existing session token is now stored in same-origin localStorage (with migration from legacy sessionStorage), allowing new tabs to bootstrap with the same server-validated session. Logout propagates across tabs.
- Added a 45-second localStorage lease for periodic dashboard refresh leadership; hidden tabs suspend polling and paper-statistics refreshes. Manual refresh and post-write synchronization remain available.
- Acknowledgement box placement now waits for the first PDF canvas to render, retries within a bounded number of frames, and clamps the box to the first page's bottom-left region.
- Refined the retirement/stamping workspace header and toolbar while preserving save, download, stamp IDs, and PDF metadata contracts.
- Bumped frontend cache token to `pearl-red-2`.
