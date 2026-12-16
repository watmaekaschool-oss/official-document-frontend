# WMK Saraban v4.0.8 — Production Release Update

## Production target (fixed)
- Apps Script ID: `1n1bx1TbGMMOjgsi5M8MQvGW3T1MO-2yY8oYT3SOH97Nz9KNgdDZ1lPNl`
- Google Sheets ID: `1Qu5xzxhDsh-D1yt16K-57O--RHe10pEXdEz0X09Ijr8`
- GitHub Pages: `https://watmaekaschool-oss.github.io/official-document-frontend`
- Production Web App: `https://script.google.com/macros/s/AKfycbwuvFnnax-kwjEv55Xkww5FYOW4OpDTvCOPP8GouaLtTghEk0cX7WX506L-jnExOhNf/exec`

This update keeps the existing v4.0.8 release identity and Production targets. It does not migrate the database or create a new Apps Script project.

## Package layout
- `appscript/` — complete Google Apps Script source and manifest.
- `github/` — complete GitHub Pages frontend root and all CSS/JS assets.
- `reports/` — validation report and SHA-256 source manifest.
- `tests/` — Node.js contract tests for login, performance, and the Pearl White & Vivid Red UI. Run with `node --test tests/*.test.cjs`.

## Login behavior
- Every supported operational role signs in with **Username only**: Teacher, Clerk, Deputy Director, Director, and Saraban System Administrator.
- The account must exist in `Users` and have `active = TRUE`.
- Inactive, unknown, and unsupported roles are rejected.
- PIN enrollment, PIN login, and password login are removed from the web login flow.
- Server-side role authorization remains enforced for each document and administration endpoint.
- The login and dashboard visual layers are replaced with the responsive Pearl White & Vivid Red design. The login form still contains only the Username field.

The existing `Users.passwordHash` column is retained for sheet compatibility and session invalidation behavior. It is not used to authenticate a login. Do not delete or shift this column.

## Important security warning
The supplied Apps Script manifest is configured with `access: ANYONE_ANONYMOUS` and executes as the deploying account. With Username-only login, anyone who can reach the Web App and knows a registered username may be able to impersonate that account. The Active check, server-side role checks, audit logging, session tokens, and rate limit do **not** prove the visitor's identity.

This is the requested convenience workflow, not strong authentication. Keep the Web App URL and the `Users` sheet restricted to the intended school community. If the system later handles information that requires stronger identity assurance, use Google Workspace identity or restore a second authentication factor.

## Frontend UI refresh
- `github/assets/css/08-pearl-red.css` is the final Pearl White & Vivid Red theme layer and must be uploaded with the other frontend assets.
- The legacy `02-layout-aurora.css` was renamed to `02-layout-support.css`; upload the renamed file and do not keep the old file path in the deployment.
- The Apps Script loader cache token is now `408-pearl-red-1`; hard-refresh after both frontend and Apps Script source have been updated.
- The release archive is not deployed automatically. Follow the separate publish steps only after reviewing and approving the source package.

## Performance changes
- PDF.js, pdf-lib, html2canvas, interact.js, and JSZip are loaded only when the user opens a feature that needs them; the login shell no longer downloads all five libraries.
- Single-document, user, recipient, and attachment lookups use exact server-side `TextFinder` lookups instead of loading every row for each lookup.
- Recipient matches are read in contiguous row blocks to reduce Spreadsheet service calls.
- Apps Script reuses Script Properties and Spreadsheet service handles within one execution.
- Persistent sessions use a short-lived Script Cache entry, while checking the corresponding live `WebSessions` row, revocation state, idle expiry, and current user credential binding.
- Dashboard business data is still read fresh for each dashboard refresh; no cross-request cache is used for document or acknowledgement state.

These are source-level optimizations. Actual response time still depends on Google Apps Script, Google Sheets, Drive, network latency, document size, and the number of active users.

## Notifications and workflow
- Telegram remains the notification transport.
- Automatic Telegram dispatch notice is sent only after the dispatch is committed and the saved document/recipient list is checked.
- Manual Telegram document sending remains Clerk-only.
- OneSignal, LINE Webhook, and Web Push implementations are not included.
- Existing workflow, document stamping, acknowledgement, attachments, downloads, and WMK Portal shortcut are retained.

## Google Sheets and Script Properties
- No sheet schema migration.
- No sheet data was modified while preparing this package.
- No Script Properties were changed while preparing this package.
- No sheet should be deleted. Keep the six required sheets: `Users`, `Documents`, `Recipients`, `Attachments`, `AuditLog`, and `WebSessions`.
- If the optional `PdfPageIndex` sheet already exists and the school uses PDF page-count statistics, keep it.
- No new columns are required. Keep the existing `Users` column order, including the legacy `passwordHash` column.
- Existing PIN-related Script Properties, if present, are no longer read by the login flow. They do not need to be manually deleted for this release.

## Publish this update to the existing Production deployment

1. In the existing Production Apps Script project, replace the source files with the matching files from `appscript/`. Keep the provided `appsscript.json` settings.
2. Save the Apps Script project.
3. In the existing GitHub repository `watmaekaschool-oss/official-document-frontend`, upload the **contents** of `github/` to the repository root, preserving the `assets/` folder structure.
4. Wait for GitHub Pages to publish.
5. Open the existing Production Web App URL and hard-refresh the browser (`Ctrl + Shift + R`).
6. In Apps Script, create a new version of the existing Web App deployment only after the source and GitHub frontend have both been updated.
7. Test one active teacher account and one active decision-role account. Then verify Portal, document list, PDF viewing/stamping, acknowledgement, download, dispatch, and Telegram delivery.

Do not change the Production Script ID, `SPREADSHEET_ID`, folder IDs, Telegram credentials, or other Script Properties as part of this code update.


## Pearl White & Vivid Red UI refresh
- New login composition with a red identity panel and a clean username-only sign-in form.
- New responsive dashboard shell with a left navigation rail, document summary cards, unified toolbar, and document workspace.
- New `github/assets/css/08-pearl-red.css` final design layer; old Aurora layout stylesheet is no longer loaded.
- Existing PDF, upload, settings, Telegram, and workflow components retain their original JavaScript behavior and receive the new theme layer.
- The package is a source release only. Production publishing requires a separate owner-approved release step.

## Frontend assets and cross-tab session (pearl-red-2)
- Upload the complete `github/` directory, including `assets/images/wmk-school-logo.png` and `assets/images/wmk-students-wai.png`, to the existing GitHub Pages repository while preserving folder paths.
- Update the existing Apps Script project with all files in `appscript/`; keep the existing Script Properties, IDs, and deployment identity.
- The login selector calls `getWmkLoginOptions()` and maps the selected display name to the existing username-only login RPC.
- Cross-tab session reuse works only when tabs use the same Apps Script Web App origin and browser storage is enabled.
- Test the new deployment in staging before updating the existing production deployment.
