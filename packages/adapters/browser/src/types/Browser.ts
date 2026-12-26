/**
 * The part of a browser that the adapter uses, so a test can hand in its own.
 * What a browser may lack is optional: without https there is no
 * `mediaDevices`, and a server has no `document`.
 *
 * @example
 * ```ts
 * const host: Browser = window;
 * ```
 */
export type Browser = {
  /** `false` for a page without https, which has none of them. */
  isSecureContext?: boolean;
  addEventListener?: (type: "focus", listener: () => void) => void;
  removeEventListener?: (type: "focus", listener: () => void) => void;
  navigator: {
    /** "ReactNative" on a phone, which has a `navigator` and no page. */
    product?: string;
    permissions?: {
      query: (descriptor: {
        name: "camera" | "microphone" | "geolocation";
      }) => Promise<BrowserPermission>;
    };
    mediaDevices?: {
      getUserMedia: (constraints: {
        video?: boolean;
        audio?: boolean;
      }) => Promise<{ getTracks: () => { stop: () => void }[] }>;
      enumerateDevices?: () => Promise<{ kind: string }[]>;
      addEventListener?: (type: "devicechange", listener: () => void) => void;
      removeEventListener?: (
        type: "devicechange",
        listener: () => void,
      ) => void;
    };
    geolocation?: {
      getCurrentPosition: (
        found: () => void,
        failed: (error: { code: number }) => void,
        options?: { timeout?: number; maximumAge?: number },
      ) => void;
    };
  };
  document?: {
    visibilityState: string;
    hasFocus?: () => boolean;
    /** Only Chrome says what a server or a frame forbids to the page. */
    featurePolicy?: { allowsFeature: (name: string) => boolean };
    addEventListener: (type: "visibilitychange", listener: () => void) => void;
    removeEventListener: (
      type: "visibilitychange",
      listener: () => void,
    ) => void;
  };
};

type BrowserPermission = {
  state: "granted" | "denied" | "prompt";
  addEventListener: (type: "change", listener: () => void) => void;
  removeEventListener: (type: "change", listener: () => void) => void;
};
