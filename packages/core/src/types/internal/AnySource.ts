import type { Answer } from "src/types/Answer";

// A source whose kind is forgotten, so nobody knows any more whether it has a `change`.
export type AnySource = {
  read: () => Promise<Answer>;
  ask: () => Promise<Answer>;
  change?: () => Promise<Answer>;
};
