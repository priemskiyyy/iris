type Ios = {
  /** The path of `Info.plist`. */
  infoPlist: string;
};

type Pods = {
  /**
   * The path of the `Podfile`, or of `react-native-permissions.json` with
   * Swift Package Manager. Only an app with react-native-permissions needs it.
   */
  podfile: string;
};

type Android = {
  /** The path of `AndroidManifest.xml`, or of the merged one that a build leaves behind. */
  manifest: string;
  /** The `minSdkVersion` of the app. Android 9 is 28, and the oldest one that Iris knows. */
  oldestAndroid?: number;
  /** What you explained in the Play Console already. */
  declaredToGooglePlay?: ("photos" | "backgroundLocation")[];
};

/**
 * The native files of an app, at least one of them.
 *
 * @example
 * ```ts
 * const files: NativeFiles = {
 *   infoPlist: "ios/Tickets/Info.plist",
 *   manifest: "android/app/src/main/AndroidManifest.xml",
 * };
 * ```
 */
export type NativeFiles =
  | (Ios & Partial<Pods & Android>)
  | (Pods & Partial<Ios & Android>)
  | (Android & Partial<Ios & Pods>);
