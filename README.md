# WMK Saraban — React frontend source

This repository contains the React frontend source and the static files served by the GitHub Pages frontend origin.

## Runtime architecture

- Google Apps Script remains the application backend and Web App entry point.
- The Apps Script project uses its own `Index.html` template to mount React at `#app-root`.
- Apps Script loads the production React bundle from `${FRONTEND_BASE_URL}/assets/react/assets/wmk-react.js` and the stylesheet from the matching `wmk-react.css` path.
- The root `index.html` in this repository is a separate GitHub Pages landing page. It is not the Apps Script `Index.html` and is not the React mount page.
- `vercel.json` preserves the existing Vercel redirect to the Apps Script Web App. Vercel is not the React build host.

## Local validation

Requires Node.js 20.19+ (Node 22 recommended).

```bash
npm install
npm run test
npm run typecheck
npm run build
```

The Vite build output is `assets/react/`. Vite is configured with `emptyOutDir: true`; therefore a build clears the existing `assets/react/` output directory before generating a fresh bundle. Do not run a production build against a directory containing assets that must be retained unless those assets have been backed up.

## GitHub Actions

`.github/workflows/react-build.yml` runs tests, TypeScript checking, and a production build, then uploads `assets/react/` as an artifact. It does not deploy the artifact to GitHub Pages and does not modify Apps Script.

## Deployment sequence

1. Commit the source and configuration to GitHub.
2. Wait for the React build workflow to pass.
3. Download and inspect the `wmk-saraban-react-assets` artifact.
4. Publish the generated `assets/react/` output to the configured GitHub Pages origin.
5. Verify the exact JavaScript and CSS URLs used by Apps Script `Index.html`.
6. Test the Apps Script Web App in a non-production/staging deployment before changing production.

Do not change Script ID, Spreadsheet ID, Script Properties, deployment identity, or production data as part of a frontend source update.
