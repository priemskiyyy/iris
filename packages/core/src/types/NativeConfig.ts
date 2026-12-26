/**
 * What the native projects must say. A line that is missing in Info.plist
 * crashes the app at the first prompt.
 *
 * @example
 * ```ts
 * const { ios, android }: NativeConfig = getNativeConfig(permissions);
 * ```
 */
export type NativeConfig = {
  ios: { infoPlist: { [key: string]: string } };
  android: { permissions: string[] };
};
