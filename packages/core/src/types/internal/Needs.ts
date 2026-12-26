import type { Kind } from "src/types/Kind";

type Need<TNeeds extends { [K in Kind]?: Kind }> = TNeeds;

// These are asked for only once another one is granted.
export type Needs = Need<{ backgroundLocation: "location" }>;
