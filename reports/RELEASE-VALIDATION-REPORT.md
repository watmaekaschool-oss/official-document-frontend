# WMK Saraban v4.0.8 — Production Update 2
## Source validation report

**Validation date:** 2026-12-16  
**Source package:** `WMK-Saraban-v4.0.8-Complete-Production.zip`  
**Release identity:** 4.0.8 (Production Update 2)

## Changes included

1. Username-only login is implemented for every supported active operational role: Teacher, Clerk, Deputy Director, Director, and Saraban System Administrator.
2. Unknown, inactive, and unsupported accounts are rejected. The login form keeps its existing visual layout and contains only the Username field.
3. PIN enrollment/login, password login, password change, password reset UI, and obsolete menu actions are removed.
4. The `Users.passwordHash` column remains in its original position for sheet compatibility and session-binding behavior. It is not used to authenticate users.
5. PDF.js, pdf-lib, html2canvas, interact.js, and JSZip are lazy-loaded only when their features are opened.
6. Single-record lookups for documents, users, recipients, and attachments use exact server-side `TextFinder` lookups. Recipient rows are grouped into contiguous reads.
7. Apps Script reuses Script Properties and Spreadsheet service handles within one execution.
8. Persistent session lookups use a 5-minute Script Cache entry but validate the live `WebSessions` row, revocation state, expiry, and current user credential binding on every cache hit.
9. Telegram workflows and existing document, dispatch, acknowledgement, attachment, download, and Portal features are retained.
10. No OneSignal, LINE Webhook, or Web Push implementation is included.

## Verification results

| Check | Result |
|---|---:|
| Apps Script `.gs` + frontend `.js` syntax checks | 20 / 20 passed |
| Inline Apps Script HTML JavaScript checks | 2 / 2 passed |
| Node contract tests | 18 / 18 passed |
| Literal frontend RPC/upload endpoints matched to backend functions | 34 / 34 |
| Frontend CSS/JS asset references found | 15 / 15 |
| Duplicate Apps Script function declarations | 0 |
| OneSignal / LINE Webhook / Web Push references in executable source | 0 |
| Production Apps Script ID and Sheet ID match the supplied target | Passed |
| Apps Script manifest JSON parse | Passed |

### Contract test coverage
- All five supported roles can sign in with Username only.
- Inactive accounts are rejected.
- Unknown and unsupported roles are rejected.
- Username-only login rate limit is enforced for every role.
- PIN/password prompts and endpoints are absent from the current login/account UI.
- Heavy libraries are not eagerly downloaded by the login shell.
- PDF features request their libraries on demand.
- Single-document and recipient lookups avoid full-table reads.
- Session cache accepts a valid live row, rejects revoked rows, recovers when row numbers move, and revokes idle-expired sessions.

## Database and deployment impact

- No Google Sheets columns or headers were changed.
- No sheet data was modified during package preparation.
- No Script Properties were changed during package preparation.
- Keep the six required sheets: `Users`, `Documents`, `Recipients`, `Attachments`, `AuditLog`, and `WebSessions`.
- Keep the existing `Users.passwordHash` column; do not delete or shift it.
- Keep optional `PdfPageIndex` if it exists and the PDF page-count feature is used.
- No sheet deletion or data migration is required.
- The existing Production Apps Script ID and Production Sheet ID are retained.
- No deployment, GitHub upload, or live Google service call was performed during source preparation.

## Not covered by these checks

The Node tests and parser checks validate source contracts and syntax; they do not emulate Google Apps Script, Google Drive permissions, GitHub Pages publishing, Telegram delivery, or the live Production deployment. After publishing both code sets to the existing Production project, perform the smoke test in the installation guide.

## Security note — Username-only authentication

The Apps Script manifest uses `ANYONE_ANONYMOUS` access and executes as the deploying account. Username-only sign-in does not verify the visitor's identity: a person who can reach the Web App and knows a registered username may impersonate that account. Active status, role checks, audit records, session tokens, and rate limiting do not replace identity verification. This behavior follows the requested login policy, but it should not be described as strong authentication.


## Pearl White & Vivid Red UI Refresh — 2026-12-16

### Scope
- Updated login UI, dashboard application shell, public landing page, and final theme stylesheet.
- Preserved Apps Script business logic, Sheets schema, RPC names, role checks, and PDF/Telegram workflow implementations.
- Updated the Apps Script frontend cache token to `wmk-v4-0-8-pearl-red-1`.

### Verification
- Automated Node.js contract tests: run during release validation; see accompanying execution report.
- JavaScript syntax checks: run for all frontend modules.
- HTML/CSS static checks and WeasyPrint static layout previews: run. Interactive Chromium screenshots: blocked by the environment and not verified.
- Live Apps Script, Google Sheets, Google Drive, Telegram, and production role integration: NOT RUN; no production credentials or deployment were used.

### Release safety
- Original uploaded ZIP preserved unchanged.
- This release is a source package only. Do not publish until the owner completes the production staging and approval process.


### Verified local results — 2026-12-16
- `node --test tests/*.test.cjs`: **25 tests passed, 0 failed**.
- `node --check` for all 9 frontend JavaScript files: passed.
- `node --check` via stdin for all 11 Apps Script `.gs` files: passed syntax parsing. This does not substitute for Apps Script runtime execution.
- Literal frontend `gasCall()` names: 32 found, all 32 matched a backend function declaration. The baseline literal RPC names in the changed modules were retained.
- UI source contract checks: Pearl Red loader token, login form contract, dashboard DOM IDs, SVG icon contracts, responsive/focus/reduced-motion rules: passed.
- Static HTML/CSS layout preview was rendered with WeasyPrint. Interactive Chromium validation could not be completed because the environment blocked browser navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`).
- Google Apps Script, Sheets, Drive, Telegram, five live role sessions, and production deployment were not exercised.


### Original input archive fingerprint
- SHA-256: `bfb346afbb0952879ad4afdcd01da0f5af606c1d7552ad253f39fe43407a028d`
- Original uploaded ZIP was preserved unchanged; all edits were made in the extracted working copy.

## Login, Session, Stamping & Performance enhancement — 2026-12-16

### Scope
- Added `getWmkLoginOptions()` returning only `{name, username}` for active users with supported roles, sorted by Thai display name from the existing Users column C.
- Updated the login selector to submit the selected existing username through the unchanged `wmkLoginStep` API.
- Moved the existing session token to same-origin localStorage with legacy sessionStorage migration and cross-tab logout propagation.
- Added visible-tab refresh leadership and paused periodic background work in hidden tabs.
- Added bounded bottom-left acknowledgement stamp placement and improved the retirement/stamping toolbar.
- Added separate school crest and student artwork assets; no database or credential changes.

### Verification
- `node --test tests/*.test.cjs`: 34 passed, 0 failed.
- Frontend JavaScript syntax: 9/9 passed.
- Apps Script `.gs` syntax parsing: 11/11 passed (Node parser only; not a Google Apps Script runtime test).
- `appsscript.json`: valid JSON.
- `git diff --check`: passed.
- Cross-tab behavior, real browser interactions, Apps Script runtime, live Sheets/Drive, Telegram, and production sessions still require staging verification.

### Operational notes
- localStorage is same-origin; tabs must open the same deployed Apps Script Web App origin to share the session.
- A browser that blocks localStorage falls back to legacy tab-scoped sessionStorage behavior; cross-tab sharing is unavailable in that browser context.
- The user selector is a public directory endpoint exposing active display names and usernames only. Username-only authentication remains a known impersonation risk and is not strengthened by this UI change.
- No production deployment was performed.
