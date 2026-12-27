// Public runtime configuration. The Apps Script deployment URL is not a secret.
// Set this to the existing Production Web App /exec URL. Never put Bot Tokens here.
window.WMK_CONFIG = window.WMK_CONFIG || {
  gasWebAppUrl: 'PASTE_EXISTING_APPS_SCRIPT_WEB_APP_EXEC_URL_HERE',
  appVersion: '5.0.0',
  bridgeTimeoutMs: 20000
};
