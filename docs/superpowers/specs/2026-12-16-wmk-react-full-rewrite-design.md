# WMK Saraban React Full Rewrite — Design Specification

## Intent
Replace the existing Vanilla JavaScript frontend with a maintainable React + TypeScript application while preserving the current WMK Saraban screens, visual design, workflows, role behavior, authentication/session contracts, Apps Script backend, and Google Sheets schema.

## Goals
- Rebuild all user-facing frontend screens with React and TypeScript.
- Preserve the approved Pearl White & Vivid Red UI, layout, navigation, typography, labels, and responsive behavior.
- Preserve the existing Google Apps Script V8 backend and `google.script.run` RPC contract.
- Preserve username-only login, the five supported roles, server-validated sessions, localStorage session sharing, BroadcastChannel logout/session synchronization, and existing permission enforcement.
- Preserve document, dispatch, acknowledgement, PDF stamping/retirement, attachment, download, Telegram, and settings workflows.
- Improve loading, interaction responsiveness, memory use, API request deduplication, and background scheduling based on measured evidence.
- Produce a source release, test evidence, performance comparison, and rollback instructions.

## Non-goals
- No visual redesign or new navigation model.
- No authentication redesign or addition of password/PIN.
- No Google Sheets schema migration or data edits.
- No replacement of Google Apps Script, Google Drive, Telegram, or existing business rules.
- No production deployment, GitHub publishing, or live service mutation without separate explicit authorization.
- No speculative optimization without profiling evidence.

## Constraints
- Existing source archive is preserved byte-for-byte in `/mnt/data/WMK-Saraban-React-Modernization-Backup/`.
- Work is performed only in `/mnt/data/WMK-Saraban-React-Modernization/`.
- Existing Apps Script `.gs` business logic remains unchanged; `Index.html` may be changed only to bootstrap the React frontend, and `10-WebApp.gs` only for a required frontend cache/version token.
- Existing RPC names, argument shapes, response shapes, DOM-visible labels, and role-gated capabilities must remain compatible.
- Keep the current CSS design tokens and visual reference; reproduce the current UI in React rather than inventing new designs.
- Use an incremental test gate per module even though the final frontend architecture is a full React rewrite.
- Production remains untouched.

## Approaches Considered
1. **Incremental React migration:** lower risk but leaves mixed legacy and React architecture for an extended period. Not selected because the owner selected a full React rewrite.
2. **Full React rewrite with UI preservation:** selected. Rebuild all frontend modules in React/TypeScript while preserving existing screens and backend contracts. This provides a coherent frontend architecture without changing business services.
3. **Standalone React SPA with a new API gateway:** rejected for this release because it would require changing authentication, hosting, API transport, and backend architecture beyond the approved scope.

## Architecture
- React + TypeScript application built by Vite.
- React component tree reproduces the existing application shell and all screens.
- Typed GAS RPC adapter wraps `google.script.run` success/failure handlers and preserves existing RPC names and payloads.
- Zustand is reserved for cross-screen client/UI state; TanStack Query manages remote server state, caching, deduplication, and invalidation.
- React.lazy and route/feature boundaries defer PDF, settings, and other non-initial modules.
- Existing PDF.js/pdf-lib and related libraries remain feature-loaded; Web Workers are used only for CPU-heavy tasks that profiling shows block the main thread.
- React mounts within the existing Apps Script HTMLService page and calls the existing backend in the same hosted runtime context.
- Vite assets are hosted using the existing frontend asset origin only after compatibility checks prove module/CORS/worker loading works from Apps Script HTMLService.

## Visual Preservation
Use current `github/assets/css/01-base.css` through `08-pearl-red.css`, current assets, the current login/dashboard markup and CSS, and visual screenshots as reference. Preserve all visible layout regions, spacing hierarchy, typography, colors, icons, table structure, action placement, modal behavior, and mobile breakpoints. Visual regression approval is required before replacing each screen.

## Data and Backend Contracts
- Backend files `01-Config.gs` through `11-PdfPageAudit.gs` remain functionally unchanged.
- Existing RPC endpoints are inventoried from literal frontend calls and backend declarations; all current endpoints must be mapped to typed service functions.
- Keep the current Users, Documents, Recipients, Attachments, AuditLog, WebSessions, and optional PdfPageIndex sheet structures unchanged.
- Preserve the existing username-only login and server-side session validation; do not treat localStorage as an authorization source.

## Security
- Never place Script Properties, secrets, spreadsheet IDs, or privileged credentials in frontend bundles.
- Keep authorization checks in Apps Script.
- Treat browser cache as presentation/data convenience only; backend remains authoritative.
- Document the existing username-only authentication and localStorage/XSS risks; do not silently alter the login policy.

## Acceptance
- Existing 34 contract tests remain green or are replaced by equivalent React-level tests with no coverage loss.
- TypeScript strict check and Vite production build pass.
- All five roles retain their role-gated functions.
- All existing RPC contracts are preserved.
- PDF output, stamp placement, retirement workflow, acknowledgement workflow, and download behavior match the baseline.
- Visual regression is accepted for desktop and mobile.
- Performance report compares the same representative flows and environment before/after; no unverified performance claims.
- No production deployment or live Google service mutation occurs in this work.
