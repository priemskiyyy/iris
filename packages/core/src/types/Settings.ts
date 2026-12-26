/**
 * How a person can undo a block. A phone opens its Settings, and a browser has
 * nothing to open, so the screen explains where to look.
 *
 * @example
 * ```ts
 * const settings: Settings = { kind: "open", open: Linking.openSettings };
 * ```
 */
export type Settings =
  { kind: "open"; open: () => Promise<void> } | { kind: "explain" };
