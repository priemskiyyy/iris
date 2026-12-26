import type { Adapter } from "src/types/Adapter";
import type { AnySource } from "src/types/internal/AnySource";

// Written out, because TypeScript cannot measure `Omit`: with it, an Iris without a camera went where one is needed.
export type AnyAdapter<TNative> = {
  name: Adapter["name"];
  native: TNative;
  sources: { [kind: string]: AnySource };
  settings: Adapter["settings"];
  watch: Adapter["watch"];
  together?: Adapter["together"];
  queue?: Adapter["queue"];
};
