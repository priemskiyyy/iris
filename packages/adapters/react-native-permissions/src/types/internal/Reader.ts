import type { Status } from "src/types/internal/Status";

/** Reads one kind and asks for it, in the words of the SDK. */
export type Reader = {
  read: () => Promise<Status>;
  ask: () => Promise<Status>;
};
