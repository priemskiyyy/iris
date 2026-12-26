import type { Answer } from "@priemskiyyy/iris";
import type { ExpoResponse } from "src/types/ExpoResponse";

/** What a response means for a kind that is granted or not, and never in part. */
export const getAnswer = (response: ExpoResponse | null): Answer<"camera"> => {
  if (response === null) {
    return { status: "unavailable" };
  }

  if (response.granted) {
    return { status: "granted" };
  }

  if (response.canAskAgain) {
    return { status: "askable", proof: "platform" };
  }

  return { status: "blocked" };
};
