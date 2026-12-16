# WMK Saraban Pearl White & Vivid Red UI Implementation Plan

> **For agentic workers:** Implement task-by-task with test-first verification. Backend data contracts and production deployment remain protected.

**Goal:** Replace the existing Aurora-era login and dashboard presentation with a responsive Pearl White & Vivid Red enterprise interface while preserving existing Apps Script workflows, RPC contracts, document/PDF behavior, permissions, and database schema.

**Architecture:** Keep the existing Vanilla JavaScript modules and Google Apps Script backend. Replace the login/dashboard presentation, add a new final theme stylesheet, and preserve existing DOM IDs/classes consumed by workflow handlers. Keep modal/PDF component CSS until equivalent replacements are verified.

**Tech Stack:** HTML, CSS, Vanilla JavaScript, Google Apps Script V8, Node.js built-in test runner, Chromium headless smoke checks.

**Spec:** Approved PHASE 00–04 plan in the conversation, 2026-12-16.

## Global Constraints
- Do not modify Google Sheets schema or stored data.
- Preserve all 34 frontend RPC contracts and their payload/response shapes.
- Preserve the five supported active login roles and current session behavior.
- Preserve lazy-loading for PDF/ZIP dependencies.
- Do not alter production Script Properties, IDs, credentials, or deploy.
- Keep the uploaded ZIP unchanged; work only in this extracted copy.
- Do not claim live Google Apps Script, Drive, or Telegram integration tests without credentials/runtime evidence.

## Review Focus
- Role-specific navigation must not expose actions to unauthorized roles.
- Dashboard re-rendering must retain all event-handler IDs and data attributes.
- Existing PDF editor, upload, attachment, notification, and settings dialogs must remain styled and usable.
- Small-screen layout must not hide search, filters, primary actions, or document table access.
- Cache-busting must cause Apps Script to request the new theme and JS assets.

## Tasks
- [x] Add failing UI contract tests for the new theme, loader, and login/dashboard surface; verify red → green.
- [x] Implement Pearl White & Vivid Red design tokens and responsive component overrides.
- [x] Rebuild login and dashboard shell while preserving functional DOM contracts.
- [x] Update Apps Script asset loader and frontend landing page/cache-busting.
- [x] Run full Node tests, syntax checks, API parity checks, JSON checks, and static layout renders.
- [ ] Live Google Apps Script / Sheets / Drive / Telegram integration and interactive Chromium validation remain unverified; do not claim production-ready until run in a staging environment.
