import type { Platform } from "src/types/mock/Platform";

// A model of a person and a platform. It knows nothing about Iris, so it can say when Iris is wrong.

export type CameraTruth = "askable" | "granted" | "blocked" | "unavailable";

export type Act =
  | { did: "ask"; reply: "allow" | "refuse" | "refuse for good" | "dismiss" }
  | { did: "change it in Settings"; to: CameraTruth }
  | { did: "come back" };

export type History = {
  platform: Platform;
  start: CameraTruth;
  acts: Act[];
};

const HIDES_BLOCKS: Record<Platform, boolean> = {
  ios: false,
  android: true,
  chrome: false,
  safari: true,
};

/** Which platform says at once that somebody has changed something. */
const REPORTS_CHANGES: Record<Platform, boolean> = {
  ios: false,
  android: false,
  chrome: true,
  safari: false,
};

/** The history as it was before the act with this number. */
const cut = (history: History, count: number): History => ({
  ...history,
  acts: history.acts.slice(0, count),
});

/** Which asks really opened a prompt: it was so that one could ask, and the screen said so. */
const listPrompts = (history: History) =>
  history.acts.flatMap((act, index) => {
    const before = cut(history, index);

    if (
      act.did !== "ask" ||
      getTruth(before) !== "askable" ||
      getShown(before) !== "askable"
    ) {
      return [];
    }

    return [act];
  });

const countRefusals = (history: History) =>
  listPrompts(history).filter(({ reply }) => reply === "refuse").length;

/** What is really so after everything that happened. */
const getTruth = (history: History): CameraTruth => {
  const last = history.acts.at(-1);

  if (last === undefined) {
    return history.start;
  }

  const before = cut(history, history.acts.length - 1);
  const truth = getTruth(before);

  if (last.did === "change it in Settings") {
    return last.to;
  }

  if (last.did === "come back" || truth !== "askable") {
    return truth;
  }

  if (getShown(before) !== "askable" || last.reply === "dismiss") {
    return truth;
  }

  if (last.reply === "allow") {
    return "granted";
  }

  if (last.reply === "refuse for good" || history.platform !== "android") {
    return "blocked";
  }

  if (countRefusals(before) > 0) {
    return "blocked";
  }

  return "askable";
};

/** Somebody asked since the last change in Settings, so even a platform that hides a block has admitted it. */
const isAdmitted = (history: History) => {
  const change = history.acts
    .map(({ did }) => did)
    .lastIndexOf("change it in Settings");

  return history.acts.some(
    ({ did }, index) =>
      index > change &&
      did === "ask" &&
      getShown(cut(history, index)) === "askable",
  );
};

/** What an honest screen shows: the truth, as far as this platform lets anybody know it. */
export const getShown = (history: History): CameraTruth => {
  const truth = getTruth(history);

  if (truth === "granted" || truth === "unavailable") {
    return truth;
  }

  if (truth === "askable" && history.platform === "ios") {
    return truth;
  }

  if (
    truth === "blocked" &&
    (!HIDES_BLOCKS[history.platform] || isAdmitted(history))
  ) {
    return truth;
  }

  if (history.acts.length === 0) {
    return "askable";
  }

  if (
    history.acts.at(-1)?.did === "change it in Settings" &&
    REPORTS_CHANGES[history.platform]
  ) {
    return "askable";
  }

  // Now the platform only guesses "askable", and a guess never ends a refusal that was proven.
  if (getShown(cut(history, history.acts.length - 1)) === "blocked") {
    return "blocked";
  }

  return "askable";
};

export const countPrompts = (history: History) => listPrompts(history).length;

/** The answer to a question about a history at its start and after each act. */
export const mapHistory = <TAnswer>(
  history: History,
  answer: (history: History) => TAnswer,
) =>
  Array.from({ length: history.acts.length + 1 }, (_, count) =>
    answer(cut(history, count)),
  );

/** What a history went through, so that a run can prove that it reached the hard cases. */
export const listStates = (history: History) =>
  history.acts.flatMap((act, index) => {
    const before = cut(history, index);
    const after = cut(history, index + 1);

    if (act.did === "ask" && getShown(before) === "askable") {
      if (getTruth(before) === "blocked") {
        return ["a hidden block was found by asking"];
      }

      if (history.platform === "android" && countPrompts(after) === 2) {
        return ["Android was asked twice"];
      }
    }

    if (act.did !== "change it in Settings") {
      return [];
    }

    if (act.to === "granted") {
      return ["granted in Settings"];
    }

    if (
      act.to === "blocked" &&
      HIDES_BLOCKS[history.platform] &&
      getShown(after) === "blocked"
    ) {
      return ["a proven block was kept"];
    }

    return [];
  });
