# WMK Saraban v4.0.8 — Pearl White & Vivid Red Frontend

This directory is the GitHub Pages / Vercel frontend root for the existing Production deployment.

- GitHub Pages: https://watmaekaschool-oss.github.io/official-document-frontend
- Apps Script Production Web App: https://script.google.com/macros/s/AKfycbwuvFnnax-kwjEv55Xkww5FYOW4OpDTvCOPP8GouaLtTghEk0cX7WX506L-jnExOhNf/exec
- Release: 4.0.8 (Production Update 2)

Upload the contents of this directory to the root of `watmaekaschool-oss/official-document-frontend`, preserving `assets/`.
Do not upload Apps Script files into this repository.

The login form accepts Username only for supported active roles. Heavy PDF and ZIP libraries are lazy-loaded when their features are used. Notifications use Telegram only; OneSignal, LINE Webhook, and Web Push code are not included.


## UI Refresh — Pearl White & Vivid Red

- Replaced the legacy login screen and dashboard shell with the Pearl White & Vivid Red interface.
- Preserved the existing Vanilla JavaScript modules, Google Apps Script RPC contracts, PDF workflow, and role-aware navigation.
- Added `assets/css/08-pearl-red.css` as the final design-system layer.
- Updated the Apps Script frontend cache-busting token to `pearl-red-1`.
- No Google Sheets schema, Script Properties, credentials, or production deployment settings were changed.
