import type { Answer } from "@priemskiyyy/iris";

/** What the panel can make of a permission: every answer that a platform gives. */
export type Status<TKind extends string = string> = Answer<TKind>["status"];
