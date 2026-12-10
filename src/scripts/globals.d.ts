/** Globals the browser scripts use. */
interface Window {
  /** Mixpanel's SDK, on production builds only (src/scripts/mixpanel.ts). */
  mixpanel?: Pick<import('mixpanel-browser').Mixpanel, 'track'>;
}

// The package's declaration for this entry re-exports only the named types.
declare module 'mixpanel-browser/src/loaders/loader-module-with-async-modules' {
  const mixpanel: typeof import('mixpanel-browser').default;
  export default mixpanel;
}
