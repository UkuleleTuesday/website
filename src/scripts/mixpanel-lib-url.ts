/**
 * Where Mixpanel's loader snippet fetches the SDK from: our own origin, which
 * netlify.toml proxies to cdn.mxpnl.com/libs/. The snippet reads this global
 * as soon as it runs, so src/scripts/mixpanel.ts imports this module before it.
 */
window.MIXPANEL_CUSTOM_LIB_URL = '/mp-lib/mixpanel-2-latest.min.js';
