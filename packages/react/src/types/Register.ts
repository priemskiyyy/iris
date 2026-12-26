/**
 * Tells the hooks which Iris the app has. Extend it once, next to the Iris.
 *
 * @example
 * ```ts
 * declare module "@priemskiyyy/iris-react" {
 *   interface Register {
 *     iris: typeof iris;
 *   }
 * }
 * ```
 */
export interface Register {}
