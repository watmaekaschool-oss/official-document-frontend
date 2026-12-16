# WMK Saraban Login, Session, Workflow and Performance Enhancement Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the approved school-branded login, reliable cross-tab sessions, automatic acknowledgement placement, improved retirement/stamping workspace, and low-jank multi-tab behavior without changing the database schema or business workflow.

**Architecture:** Keep Google Apps Script as the authentication and data authority. The login selector displays active users ordered by Users column C (name) but submits the existing username to `wmkLoginStep`. Store the existing session token in same-origin localStorage to share it across tabs, synchronize logout/session changes, and keep one dashboard refresh in flight per tab. Improve acknowledgement stamp placement against the rendered first PDF page and refine the stamping workspace without changing stamp payload contracts.

**Tech Stack:** Existing Vanilla JavaScript, CSS, Google Apps Script V8, Google Sheets, Node.js `node:test`.

**Spec:** User-approved WMK Saraban login mockup and six requested enhancements in the 2026-12-16 conversation.

## Global Constraints
- No password, PIN, or OTP fields.
- Preserve `wmkLoginStep(username, clientInfo)`, existing session validation, role checks, workflow state, PDF capture format, and Google Sheets schema.
- Active roles remain Teacher, Clerk, Deputy Director, Director, System Admin.
- Login choices display Users column C (`name`) sorted alphabetically; selection submits the matching existing username.
- Do not deploy, push, or modify live Apps Script properties.
- Keep the original release ZIP untouched; work only in this isolated copy.

## Review Focus
- Duplicate display names: ensure each option remains unambiguous using the existing username as secondary text.
- Missing/disabled users: never return inactive accounts or unsupported roles in login choices.
- Logout in another tab: clear local state and return all open tabs to login.
- Expired/revoked sessions: do not silently continue using stale localStorage tokens.
- PDF not yet rendered/rotated: acknowledgement box placement must wait for actual canvas geometry and clamp inside page bounds.

---

### Task 1: Login user selector
**Files:** Modify `appscript/10-WebApp.gs`, `github/assets/js/auth.js`, `github/assets/css/08-pearl-red.css`; Test `tests/login-contract.test.cjs`.
- [x] Add failing contract test for a safe login-options endpoint that returns active supported users sorted by `name`, with `{name, username}` only.
- [x] Run test and confirm expected failure.
- [x] Implement `getWmkLoginOptions()` using `readUsers_()`, filtering with `isUsernameLoginEligible_`, sorting by Thai name, and returning only display name + username.
- [x] Change login form to accessible `<select>` populated via `gasCall('getWmkLoginOptions')`; submit selected username to unchanged `wmkLoginStep`.
- [x] Add compact two-line slogan and school identity/student visual styling, using available approved logo/visual assets only if present in source.
- [x] Run login contract tests.

### Task 2: Shared cross-tab session
**Files:** Modify `github/assets/js/core.js`, `github/assets/js/auth.js`; Test `tests/session-cache-contract.test.cjs` and add cross-tab contract assertions.
- [x] Write failing tests asserting token initialization/persistence uses localStorage and storage events handle token removal/change.
- [x] Run tests and confirm failure.
- [x] Read token from localStorage first with a one-time migration from sessionStorage; persist the existing token in localStorage after successful login.
- [x] On logout/session clear, remove shared token and broadcast a logout event; receiving tabs clear their in-memory state without recursively broadcasting.
- [x] Add cross-tab session bootstrap: new tab loads the shared token and validates it via the existing dashboard/session endpoint before showing protected content.
- [x] Keep token out of URL, logs, and BroadcastChannel payloads.
- [x] Run session and login contract tests.

### Task 3: Acknowledgement stamp placement
**Files:** Modify `github/assets/js/pdf-editor.js`, relevant CSS; Test new `tests/acknowledgement-placement-contract.test.cjs`.
- [x] Add failing tests for bottom-left placement, retry when PDF canvas is not yet rendered, and clamping within page bounds.
- [x] Run tests and confirm failure.
- [x] Make placement await page render/layout via bounded animation-frame retries; calculate left/top from first page canvas and box dimensions; clamp to page rectangle; call `updateStampPageTarget` after final placement.
- [x] Reposition after PDF page render/zoom and after acknowledgement capacity rebuild, without overwriting user drag after manual movement.
- [x] Run acknowledgement and PDF-related contract tests.

### Task 4: Retirement / stamping workspace UX
**Files:** Modify `github/assets/js/pdf-editor.js`, relevant CSS; Test new `tests/stamping-workspace-contract.test.cjs`.
- [x] Add failing structural tests for responsive toolbar, visible document context, separated stamp controls, and non-overlapping save/download actions.
- [x] Run tests and confirm failure.
- [x] Refine workspace header, toolbar grouping, stamp control hierarchy, and mobile overflow while preserving element IDs, role-based visibility, stamp IDs, capture metadata, and save API payload.
- [x] Run all PDF and workflow tests.

### Task 5: Multi-tab/background performance
**Files:** Modify `github/assets/js/auth.js`, `github/assets/js/core.js`, `github/assets/js/dashboard.js` as required; Test `tests/performance-contract.test.cjs`.
- [x] Add failing tests for visibility-aware refresh, request coalescing, no duplicate refresh loops, and idle-tab behavior.
- [x] Run tests and confirm failure.
- [x] Ensure one refresh request per tab/session, suspend periodic polling while hidden, perform one coalesced refresh on visibility/focus/online, and retain BroadcastChannel/storage change signals.
- [x] Defer noncritical rendering with requestIdleCallback fallback; avoid rerendering open PDF/modal/editor or active form inputs.
- [x] Add pagehide cleanup for timers/listeners where safe.
- [x] Run performance/session/regression tests.

### Task 6: Release validation
**Files:** Update `reports/IMPLEMENTATION-REPORT.md`, `reports/RELEASE-VALIDATION-REPORT.md`, `reports/SOURCE-MANIFEST-SHA256.txt`, `appscript/CHANGELOG.md`.
- [x] Run every test file and JavaScript/Apps Script syntax checks.
- [x] Verify source tree, ZIP integrity, manifest hashes, and unchanged backend/schema contracts.
- [x] Package a separate release ZIP; do not deploy.
