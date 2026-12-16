# WMK Saraban React Modernization — Progress Report

Date: 2026-12-17
Branch: `feat/wmk-react-full-rewrite`

## Safety boundary

- Original source archive remains in `WMK-Saraban-React-Modernization-Backup/` and is not modified.
- All implementation work is isolated in this repository and feature branch.
- Google Apps Script backend, Google Sheets, Script Properties, GitHub remote, and Production deployment have not been changed.

## Implemented in the local React worktree

- React 18 + TypeScript + Vite project manifest and strict TypeScript configuration.
- Vite output configured for `github/assets/react/` with relative asset paths and a build manifest.
- React entry point mounting at `#app-root`.
- Google Apps Script RPC adapter using existing `google.script.run` success/failure handlers.
- Typed RPC contract catalog matching the literal RPC endpoints used by the legacy frontend.
- Authentication, login user selector, server-validated session bootstrap, and cross-tab storage/BroadcastChannel handling.
- React application shell and role-aware dashboard navigation.
- Lazy-loaded PDF workspace, upload modal, settings, and manual Telegram module.
- GitHub Actions workflow for tests, typecheck, and build artifact upload only; no deployment step.
- Dashboard document selectors now preserve receive-number sorting, legacy acknowledgement filters, search fields, and page slicing. React dashboard includes status filtering and pagination controls.

## Verification performed

- `node --test tests/*.test.cjs tests/compatibility/*.test.cjs`: **51 passed, 0 failed**.
- Focused dashboard selector and UI contract tests: **4 passed, 0 failed**.
- The two new dashboard selector tests were observed failing before implementation because the selector module did not exist, then passed after implementation.

## Environment blocker — not a code failure

- `npm install --no-audit --no-fund` could not resolve `registry.npmjs.org`; npm logs show `EAI_AGAIN` for package metadata requests.
- No `node_modules/` or `package-lock.json` was generated.
- `npm run build` cannot run because Vite is not installed (`vite: not found`, exit 127).
- `npm run typecheck` cannot complete because project type packages (`@types/node`, `vite/client`, React types) are not installed.

The dependency blocker must be cleared by a build environment with npm registry access. The checked-in GitHub Actions workflow is intended to run in GitHub's hosted runner after the branch is uploaded, but it has not been executed because no push or remote publication was authorized.

## Remaining release gates

- Complete parity for all legacy Dashboard actions, calendar filtering, bulk acknowledgement, document administration, attachments, reminders, and multi-document Telegram workflows.
- Complete React stamping/retirement workspace and verify PDF output against fixtures.
- Complete all five role-specific end-to-end workflows.
- Resolve and manually verify Apps Script HTMLService module/CORS/worker loading before changing `appscript/Index.html`.
- Generate `package-lock.json`, run actual Vite production build, TypeScript check, browser tests, and performance comparisons.
- Create final source ZIP and checksum manifest only after the above gates pass.

## Deployment status

Not deployed. No GitHub push, Google Apps Script deployment, Google Sheets mutation, Script Properties change, or Telegram message was performed.

## Additional work completed in the next implementation pass

- Added a React token layer whose Pearl White, Vivid Red, gold, text, border, radius, and motion values are asserted against the existing approved `08-pearl-red.css` values.
- Added shared accessible React primitives: Button, Input, Select, Modal, Spinner, and Toast; imported their shared CSS without changing existing screen tokens.
- Added keyboard focus, reduced-motion, and modal/field accessibility contract checks.
- Dashboard filtering and pagination remain covered by focused behavior tests.
