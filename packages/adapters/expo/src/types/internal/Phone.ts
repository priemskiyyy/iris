import type { AppStateLike } from "@priemskiyyy/iris";
import type { LinkingLike } from "src/types/LinkingLike";

/** What the sources need to know of the phone that the app runs on. */
export type Phone = {
  linking: LinkingLike;
  appState: AppStateLike;
  isAndroid: boolean;
};
