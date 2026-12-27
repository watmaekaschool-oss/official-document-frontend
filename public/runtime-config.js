// Public runtime configuration. The Apps Script deployment URL is not a secret.
// Set this to the existing Production Web App /exec URL. Never put Bot Tokens here.
window.WMK_CONFIG = window.WMK_CONFIG || {
  gasWebAppUrl: 'https://script.google.com/macros/s/AKfycbwuvFnnax-kwjEv55Xkww5FYOW4OpDTvCOPP8GouaLtTghEk0cX7WX506L-jnExOhNf/exec',
  appVersion: '5.0.0',
  bridgeTimeoutMs: 20000
};
