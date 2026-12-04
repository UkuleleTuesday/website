/** Globals the browser scripts use. */
interface Window {
  /** Mixpanel's SDK, on production builds only (src/scripts/mixpanel.ts). */
  mixpanel?: {
    init(token: string, config?: Record<string, unknown>): void;
    track(event: string, properties?: Record<string, unknown>, options?: Record<string, unknown>): void;
  };
  /** Read by Mixpanel's loader snippet: where to load the SDK from (src/scripts/mixpanel-lib-url.ts). */
  MIXPANEL_CUSTOM_LIB_URL?: string;
}
