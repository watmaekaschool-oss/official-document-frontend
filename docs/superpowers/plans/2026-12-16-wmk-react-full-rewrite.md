# WMK Saraban React Full Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the complete WMK Saraban frontend with React + TypeScript while preserving the current screens, behavior, backend, database, authentication, permissions, and release boundary.

**Architecture:** React + TypeScript + Vite will own all frontend UI. A typed adapter will preserve the existing Apps Script `google.script.run` RPC contracts; Apps Script business logic and Google Sheets remain authoritative and unchanged.

**Tech Stack:** React, TypeScript, Vite, Zustand, TanStack Query, Vitest, React Testing Library, Playwright (if browser runtime is available), existing PDF.js/pdf-lib dependencies loaded on demand.

**Spec:** `docs/superpowers/specs/2026-12-16-wmk-react-full-rewrite-design.md`

## Global Constraints
- Preserve the existing Pearl White & Vivid Red UI and all screen layouts.
- Preserve all existing frontend-visible behavior and all five supported roles.
- Preserve existing Apps Script RPC names, argument shapes, response shapes, and backend authorization.
- Do not change Google Sheets schema or data.
- Do not redesign username-only authentication or weaken server-side session validation.
- Do not deploy, publish, push, or modify live Google services.
- Keep the original archive byte-for-byte in the backup directory.
- Use TDD for behavior changes and run the complete relevant test suite after each task.

## Review Focus
1. Same user opening the app in multiple tabs must share a server-valid session and logout propagation must invalidate all tabs.
2. Each of the five roles must see exactly the same allowed actions and must not gain access through client-side state.
3. PDF files with multiple pages, large page dimensions, rotation, and different zoom levels must retain correct rendering and stamp coordinates.
4. Slow, failed, duplicate, and out-of-order RPC responses must not corrupt current UI state or show stale data as current.
5. Mobile viewport, Thai text wrapping, keyboard navigation, reduced-motion preference, and missing/blocked CDN assets must remain usable.

---

### Task 0: Preserve baseline and establish isolated working repository

**Files:**
- Existing backup: `/mnt/data/WMK-Saraban-React-Modernization-Backup/WMK-Saraban-v4.0.8-Login-Session-Performance-Enhancement.ORIGINAL.zip`
- Create: `.git/` in the extracted working copy only
- Preserve: `reports/SOURCE-MANIFEST-SHA256.txt`

**Interfaces:**
- Input: approved Enhancement ZIP.
- Output: extracted working copy, SHA-256 verified archive backup, local baseline commit.

- [x] Copy original archive to backup directory and record SHA-256.
- [x] Verify original and backup hashes match.
- [x] Verify ZIP integrity and extract to a separate working directory.
- [x] Run `node --test tests/*.test.cjs`; baseline must report 34 passed, 0 failed.
- [x] Run `node --check` on all 9 frontend JavaScript files and Node syntax parsing on all 11 `.gs` files.
- [x] Initialize local Git repository and commit the untouched extracted baseline plus the approved design and plan documents.

### Task 1: React/Vite and Apps Script HTMLService compatibility spike

**Files:**
- Create: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`
- Create: `src/main.tsx`, `src/compatibility/HtmlServiceProbe.tsx`
- Create: `tests/compatibility/htmlservice-bootstrap.test.tsx`
- Modify: none of the production HTML or Apps Script files until the spike is verified.

**Interfaces:**
- Produces: `mountWmkReact(root: HTMLElement): void` and a Vite build whose assets can be served from the configured frontend origin.
- Must test module loading, dynamic chunks, CSS, asset paths, and a stubbed `google.script.run` call.

- [ ] Add the failing compatibility test proving the probe mounts and invokes the injected GAS runner adapter.
- [ ] Run the focused test and confirm it fails for the missing React entry/adapter.
- [ ] Add React, ReactDOM, TypeScript, Vite, Vitest, jsdom, and Testing Library dependencies; generate lockfile.
- [ ] Configure strict TypeScript and Vite output to `github/assets/react/` with stable hashed chunks and correct `base` URL.
- [ ] Implement the minimal React probe and a fake `google.script.run` harness for tests.
- [ ] Run focused tests and `npm run build`; confirm the build emits entry, CSS, and dynamic chunk assets.
- [ ] Verify built asset references are relative to the configured public base and no secrets/config values are embedded.
- [ ] Record a staging-only manual verification checklist for Apps Script HTMLService module/CORS/worker behavior. Do not deploy or call live services in this task.

### Task 2: Design tokens, shared primitives, and visual baseline harness

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/global.css`
- Create: `src/components/ui/Button.tsx`, `Input.tsx`, `Select.tsx`, `Modal.tsx`, `Spinner.tsx`, `Toast.tsx`
- Create: `src/components/layout/AppShell.tsx`, `Sidebar.tsx`, `Topbar.tsx`
- Create: `tests/visual/design-token-contract.test.ts`
- Reference unchanged: `github/assets/css/01-base.css` through `08-pearl-red.css`, image assets, existing login/dashboard markup.

**Interfaces:**
- Components receive typed props and do not call GAS directly.
- Design tokens preserve existing CSS variable values, fonts, spacing, breakpoints, focus states, and reduced-motion behavior.

- [ ] Add tests asserting the approved Pearl White & Vivid Red token values and required focus/reduced-motion tokens.
- [ ] Verify tests fail before tokens/components exist.
- [ ] Implement token stylesheet by transcribing current approved design values, not inventing new values.
- [ ] Implement shared primitives with accessible labels, keyboard support, and existing visual states.
- [ ] Run focused tests and visual snapshots at baseline desktop/mobile viewport sizes.

### Task 3: Typed Google Apps Script RPC and service layer

**Files:**
- Create: `src/services/gas/gasRunner.ts`, `rpcContracts.ts`, `rpcClient.ts`
- Create: `src/services/api/authApi.ts`, `documentsApi.ts`, `workflowApi.ts`, `settingsApi.ts`, `notificationsApi.ts`, `pdfApi.ts`
- Create: `src/types/api.ts`, `src/types/domain.ts`
- Create: `tests/contracts/rpc-contracts.test.ts`, `tests/services/gas-runner.test.ts`

**Interfaces:**
- `gasCall<T>(functionName: string, ...args: unknown[]): Promise<T>` wraps `google.script.run` success/failure handlers.
- Typed API methods preserve existing backend function names and payload structures; no RPC renaming.

- [ ] Inventory every literal RPC/upload endpoint from the existing frontend and match each to a backend declaration.
- [ ] Add contract tests for all existing endpoints and representative argument/response shapes.
- [ ] Verify the contract tests fail when a required endpoint is absent or payload mapping changes.
- [ ] Implement the GAS runner wrapper with timeout/error normalization but no automatic retry for non-idempotent operations.
- [ ] Implement typed service functions for all current endpoint groups.
- [ ] Run the full contract suite and verify endpoint parity with the baseline inventory.

### Task 4: Authentication, user selector, session, and cross-tab state

**Files:**
- Create: `src/features/auth/LoginPage.tsx`, `UserSelector.tsx`, `authStore.ts`, `authService.ts`, `sessionSync.ts`
- Create: `tests/features/auth/login.test.tsx`, `session-sync.test.ts`
- Preserve backend: `appscript/05-Auth.gs`, `appscript/04-Users.gs`

**Interfaces:**
- Login options API returns the existing `{name, username}` data.
- Login submits selected username through the unchanged `wmkLoginStep` contract.
- Session state is a UI reflection of the backend-validated session, never an authorization source.

- [ ] Add tests for five roles, inactive/unknown users, duplicate display names, selection order, and username-only login.
- [ ] Add cross-tab tests for localStorage migration, BroadcastChannel updates, logout propagation, and expired/revoked session handling.
- [ ] Verify tests fail for the unimplemented React auth flow.
- [ ] Implement login UI matching current approved Login screen and existing logo/student assets.
- [ ] Implement session bootstrap and cross-tab synchronization preserving current storage key and event semantics.
- [ ] Run auth/session tests and all baseline auth contract tests.

### Task 5: Application shell, routing, dashboard, and document list

**Files:**
- Create: `src/app/App.tsx`, `router.tsx`, `queryClient.ts`
- Create: `src/features/dashboard/DashboardPage.tsx`, `DashboardCards.tsx`, `DocumentTable.tsx`, `DocumentFilters.tsx`, `DocumentPagination.tsx`
- Create: `src/stores/uiStore.ts`, `src/stores/documentViewStore.ts`
- Create: `tests/features/dashboard/dashboard.test.tsx`, `document-table.test.tsx`

**Interfaces:**
- App shell receives authenticated user/session and renders role-aware navigation.
- Dashboard uses typed services and TanStack Query; visible rows, filters, pagination, sorting, counts, and actions retain baseline behavior.

- [ ] Add tests for dashboard loading, empty/error states, pagination, filters, sorting, and role-aware action visibility.
- [ ] Verify tests fail before the React dashboard is implemented.
- [ ] Implement app shell to visually match existing sidebar, topbar, cards, toolbar, and document workspace.
- [ ] Implement query keys, stale times, invalidation, and request deduplication without caching authorization decisions.
- [ ] Implement table rendering and add virtualization only if measured row counts justify it.
- [ ] Run dashboard tests and compare desktop/mobile screenshots against the approved baseline.

### Task 6: Documents, uploads, dispatch, and workflow modules

**Files:**
- Create: `src/features/documents/` components and hooks
- Create: `src/features/workflow/` components and hooks
- Create: `tests/features/documents/`, `tests/features/workflow/`

**Interfaces:**
- All create/update/dispatch operations call existing typed API methods.
- Mutations invalidate only affected query keys and preserve server-generated IDs/statuses.

- [ ] Add tests for upload metadata, validation, duplicate submission prevention, dispatch recipients, priority, and workflow transitions.
- [ ] Verify tests fail before React document/workflow pages exist.
- [ ] Implement document detail, upload, attachment, download, and dispatch screens matching existing UI.
- [ ] Implement mutation pending/error/success states and safe cache invalidation.
- [ ] Run module tests and RPC contract tests.

### Task 7: Acknowledgement, notifications, Telegram, and settings

**Files:**
- Create: `src/features/acknowledgement/`
- Create: `src/features/notifications/`
- Create: `src/features/telegram/`
- Create: `src/features/settings/`
- Create: corresponding tests under `tests/features/`

**Interfaces:**
- Preserve existing acknowledgement, notification, Telegram, recipient manager, and download manager RPC contracts.
- Keep role gating enforced by backend and mirrored in UI only for presentation.

- [ ] Add tests for acknowledgement actions, unread/read state, notification deep links, Telegram manual send, recipient assignment, and settings permissions.
- [ ] Verify tests fail before feature components exist.
- [ ] Implement each feature in isolated React modules with lazy boundaries where appropriate.
- [ ] Run feature tests and verify all role-gated actions match the baseline.

### Task 8: PDF workspace, stamping, and retirement

**Files:**
- Create: `src/features/pdf/PdfWorkspace.tsx`, `PdfViewer.tsx`, `PdfToolbar.tsx`, `StampLayer.tsx`, `RetirementPanel.tsx`
- Create: `src/features/pdf/pdfLoader.ts`, `pdfWorker.ts` only if justified
- Create: `tests/features/pdf/pdf-render.test.ts`, `stamp-placement.test.ts`, `pdf-save-contract.test.ts`

**Interfaces:**
- Preserve existing PDF.js/pdf-lib behavior and existing save/download/stamp RPC contracts.
- Stamp coordinates remain page-relative and match the existing bottom-left acknowledgement placement and retirement workflow.

- [ ] Add tests for multi-page rendering, rotated pages, zoom, bottom-left acknowledgement stamp bounds, retirement stamp placement, and saved PDF output metadata.
- [ ] Verify tests fail before React PDF workspace exists.
- [ ] Implement lazy-loaded PDF workspace and load only required libraries when opened.
- [ ] Implement deterministic cleanup for canvases, object URLs, listeners, workers, and large buffers.
- [ ] Compare generated PDF page count, dimensions, text, and stamp coordinates with baseline fixtures.
- [ ] Run PDF tests and existing PDF contract tests.

### Task 9: Background scheduling, cache policy, and performance optimization

**Files:**
- Create: `src/services/background/refreshCoordinator.ts`, `cachePolicy.ts`
- Create: `src/hooks/useVisibilityRefresh.ts`
- Create: `tests/performance/background-coordination.test.ts`, `cache-invalidation.test.ts`

**Interfaces:**
- One visible-tab leader owns periodic refresh using the existing shared lease semantics.
- Hidden tabs pause periodic refresh while manual refresh and post-write synchronization remain available.

- [ ] Add tests for leader election/lease expiry, hidden tabs, duplicate requests, stale responses, and cache invalidation after mutations.
- [ ] Verify tests fail before coordinator and query policies exist.
- [ ] Implement refresh coordination without changing server session validation.
- [ ] Profile dashboard, search, and PDF flows; optimize only measured hot paths.
- [ ] Record before/after initial bundle, LCP/FCP/INP where measurable, RPC timings, long tasks, and memory snapshots.
- [ ] Run performance tests and document any metrics unavailable in the environment.

### Task 10: Apps Script bootstrap, production build, release, and rollback package

**Files:**
- Modify: `appscript/Index.html` only for React mount and entry loading
- Modify: `appscript/10-WebApp.gs` only if frontend cache/version token must change
- Create: `tests/integration/appscript-bootstrap.test.ts`
- Create: `reports/REACT-MIGRATION-VALIDATION.md`, `reports/PERFORMANCE-BEFORE-AFTER.md`, `reports/ROLLBACK-GUIDE.md`
- Create: release ZIP and SHA-256 manifest

**Interfaces:**
- Apps Script HTMLService renders `#app-root`, bootstrap config, and React entry asset.
- Existing Apps Script backend functions and Google Sheets schema remain unchanged.

- [ ] Add integration tests for bootstrap config, app root, asset URL resolution, and preservation of existing RPC bridge availability.
- [ ] Verify tests fail before React bootstrap integration is added.
- [ ] Integrate Vite production entry into `appscript/Index.html` after compatibility checks pass.
- [ ] Run full unit/contract/integration suites, strict TypeScript check, production build, source syntax checks, and ZIP integrity checks.
- [ ] Run visual regression for desktop/mobile and all five role layouts where browser tooling is available.
- [ ] Create source release ZIP, SHA-256 manifest, installation and rollback documentation.
- [ ] Confirm no GitHub push, production deployment, Sheet edit, Script Property edit, or Telegram send occurred.

## Release Gate
A release is eligible for owner review only when all automated tests, type checks, production build, RPC parity, role tests, PDF checks, and available visual regression checks pass. Any live Apps Script staging verification must be explicitly scheduled and authorized separately. Production deployment always requires separate explicit approval.


## Execution Ledger — 2026-12-16

- Backup created before implementation: `WMK-Saraban-React-Modernization-Backup/WMK-Saraban-v4.0.8-Login-Session-Performance-Enhancement.ORIGINAL.zip`.
- Original and backup SHA-256: `59257e9c199e4998b0ea19f7576aa1593c80c145e6153e96bec07aac68d5bf32` (exact match).
- ZIP integrity: passed; 57 archive entries.
- Working copy extracted separately at `/mnt/data/WMK-Saraban-React-Modernization/`.
- Local Git baseline commit: `ffe896b`; implementation branch: `feat/wmk-react-full-rewrite`.
- Baseline tests: `node --test tests/*.test.cjs` — 34 passed, 0 failed.
- Syntax checks: 9/9 frontend JavaScript files passed; 11/11 Apps Script `.gs` files passed Node syntax parsing.
- Dependency installation attempt: blocked because DNS resolution for `registry.npmjs.org` returned `EAI_AGAIN`. React, Vite, Vitest, and related dependencies are not installed. Temporary `npm init` file was removed; no partial package manifest retained.
- No React production code, Apps Script source, GitHub source, Google Sheets, Script Properties, or production deployment was changed.
- Next action when npm registry access is available: install approved toolchain, implement Task 1 compatibility tests first, then build the minimal React/HTMLService probe and validate it.
