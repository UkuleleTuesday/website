// Load the pinned SDK in a separate chunk so it doesn't delay DOMContentLoaded.
// The async-modules entry leaves optional bundles such as session replay out.
export async function initMixpanel() {
  const { default: mixpanel } = await import('mixpanel-browser/src/loaders/loader-module-with-async-modules');
  mixpanel.init('04eaf7b10f676ae6014416d3bb1486ec', {
    api_host: '/mp',
    autocapture: true,
    disable_persistence: true,
  });

  window.mixpanel = mixpanel;
}
