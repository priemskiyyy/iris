import { Platform } from "react-native";

type ReportParts = { states: string[]; calls: string[] };

/** All that somebody has to know who was not there, as text. */
export const writeReport = (sdk: string, { states, calls }: ReportParts) =>
  [
    `Iris over ${sdk}, ${Platform.OS} ${Platform.Version}, ${new Date().toISOString()}`,
    "What was tapped and what the SDK answered",
    calls.join("\n"),
    "What Iris made of it",
    states.join("\n\n"),
  ].join("\n\n");
