/** What the SDK says. On Android "denied" also stands for a block, until somebody asks. */
export type Status =
  "unavailable" | "blocked" | "denied" | "granted" | "limited";
