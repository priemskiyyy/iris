import type { PartialKind } from "src/types/PartialKind";

// A plain string may be any kind, so it has to count as one that can be granted in part.
export type OnlyPartial<TKind extends string, TValue> = string extends TKind
  ? TValue
  : TKind extends PartialKind
    ? TValue
    : never;
