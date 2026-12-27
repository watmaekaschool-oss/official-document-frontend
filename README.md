# WMK Saraban v5.0.0 — GitHub Pages Frontend

1. Copy the contents of this folder into the existing `official-document-frontend` repository.
2. Set `public/runtime-config.js` → `gasWebAppUrl` to the existing Apps Script Web App `/exec` URL.
3. Keep `vite.config.ts` base at `/official-document-frontend/` while the repository slug remains unchanged.
4. Enable GitHub Pages with GitHub Actions and push to `main`.
5. Never copy Apps Script source, Script Properties, Bot Tokens, or private reference archives into this repository.

The frontend calls Apps Script through a hidden HtmlService bridge iframe. Do not replace this with direct cross-origin JSON `fetch` unless the API transport is redesigned and verified.
