import type { NativeFiles } from "src/types/NativeFiles";

/** A kind that Google Play wants a declaration for. */
export type DeclaredKind = NonNullable<
  NativeFiles["declaredToGooglePlay"]
>[number];
