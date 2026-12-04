/**
 * Mixpanel analytics, in production builds only (ENABLE_ANALYTICS=true, see
 * src/layouts/Base.astro).
 *
 * This is Mixpanel's standard integration: its official loader snippet,
 * bundled unmodified from the pinned mixpanel-browser package, followed by
 * mixpanel.init(). The two proxy settings Mixpanel documents keep every
 * request on our own origin, because tracking protection and ad blockers
 * refuse Mixpanel's own hosts (issue #125): netlify.toml forwards /mp-lib/*
 * to cdn.mxpnl.com/libs/ and /mp/* to api-eu.mixpanel.com (EU data residency).
 */
// Must come first: the snippet reads MIXPANEL_CUSTOM_LIB_URL when it runs.
import './mixpanel-lib-url';
import 'mixpanel-browser/dist/mixpanel-jslib-snippet.min.js';

window.mixpanel!.init('04eaf7b10f676ae6014416d3bb1486ec', {
  api_host: '/mp',
  // Where the SDK would fetch its optional bundles (session replay, flags) from.
  lib_base_path: '/mp-lib/',
  autocapture: true,
  disable_persistence: true,
});
