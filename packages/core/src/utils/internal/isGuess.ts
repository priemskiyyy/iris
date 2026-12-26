import type { Answer } from "src/types/Answer";

/** Whether the platform itself is not sure of what it says. */
export const isGuess = (answer: Answer) => {
  if (answer.status === "askable" || answer.status === "blocked") {
    return answer.proof === "none";
  }

  return false;
};
