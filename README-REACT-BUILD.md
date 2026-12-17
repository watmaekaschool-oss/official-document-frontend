# WMK Saraban React Source Package

This package intentionally contains only two top-level folders:

- `github/` — upload the **contents** of this folder to the root of the existing GitHub Pages repository.
- `appscript/` — copy these Apps Script source files into the existing WMK Apps Script project.

## Important: build before activating the React loader

The Apps Script `Index.html` loads the React production assets from:

- `https://<your-github-pages-origin>/assets/react/assets/wmk-react.js`
- `https://<your-github-pages-origin>/assets/react/assets/wmk-react.css`

The React source and Vite configuration are included under `github/`. The GitHub Actions workflow builds the assets and uploads them as an artifact. It does **not** deploy GitHub Pages and does **not** update Apps Script.

## Safe installation sequence

1. Back up the current GitHub repository and Apps Script project.
2. Upload the contents of `github/` to a separate Git branch first, not directly to the production branch.
3. Wait for the `WMK React Build (No Deployment)` GitHub Actions workflow to finish.
4. Confirm tests, TypeScript check, and Vite build all pass.
5. Download the `wmk-saraban-react-assets` artifact from that workflow run.
6. Extract its `assets/react/` directory into the GitHub repository at `assets/react/`.
7. Review the complete diff and test the GitHub Pages preview.
8. Only after the frontend assets are available and verified, copy `appscript/` into the existing Apps Script project and test using a staging deployment.
9. Do not update the production deployment until the owner explicitly approves it.

## Backend and data preservation

- This package does not include a database migration.
- Do not change Spreadsheet IDs, Script IDs, Script Properties, folder IDs, or deployment identity.
- Do not delete or rename existing Sheets.
- Keep the existing authentication, session, role and RPC contracts.
- The Apps Script files are source files only; runtime integration must still be tested in Apps Script.

## Current validation limitation

This archive is a **source/build handoff package**, not a verified production release. The current development environment cannot resolve `registry.npmjs.org` (`EAI_AGAIN`), so the Vite production bundle and full browser/Apps Script runtime integration have not been verified here. GitHub Actions is included to perform the dependency installation and build in GitHub's runner. Do not deploy this package to production unless that workflow passes and staging tests are completed.


## Vercel output layout

The Vercel build output directory is `dist`. React files are emitted under `dist/assets/react/assets/` so the existing Apps Script URLs remain unchanged. Static school images are copied from `public/assets/images/` to `dist/assets/images/`. See `VERCEL-SETUP-TH.md` for the required Vercel settings.
