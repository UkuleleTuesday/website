/** Globals the browser scripts use. */
interface Window {
  /** Mixpanel's SDK, on production builds only (static/js/mixpanel.js). */
  mixpanel?: {
    track(event: string, properties?: Record<string, unknown>, options?: Record<string, unknown>): void;
  };
}
