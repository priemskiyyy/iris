import type { Platform } from "src/types/mock/Platform";
import type { Settings } from "src/types/Settings";

type Behavior = {
  /** Whether a read admits a block that nobody asked about since it was set. */
  admitsBlocks: boolean;
  /** Whether an "askable" can be believed. */
  proof: "platform" | "none";
  /** After this many refusals the platform shows no prompt any more. */
  refusals: number;
  /** Whether it says at once that somebody changed a permission, and not only that they came back. */
  reportsChanges: boolean;
  /** Whether somebody who has a part finds a button for the rest. */
  offersTheRest: boolean;
  /** What is changed in Settings, because nothing opens in the app for it. */
  changedInSettings: string[];
  /** What one prompt asks for at once. */
  together: string[];
  settings: Settings;
};

const phoneSettings: Settings = { kind: "open", open: async () => {} };

const browserSettings: Settings = { kind: "explain" };

export const BEHAVIORS: Record<Platform, Behavior> = {
  ios: {
    admitsBlocks: true,
    proof: "platform",
    refusals: 1,
    reportsChanges: false,
    offersTheRest: false,
    changedInSettings: ["location"],
    together: [],
    settings: phoneSettings,
  },
  android: {
    admitsBlocks: false,
    proof: "none",
    refusals: 2,
    reportsChanges: false,
    offersTheRest: true,
    changedInSettings: [],
    together: [],
    settings: phoneSettings,
  },
  chrome: {
    admitsBlocks: true,
    proof: "none",
    refusals: 1,
    reportsChanges: true,
    offersTheRest: true,
    changedInSettings: [],
    together: ["camera", "microphone"],
    settings: browserSettings,
  },
  safari: {
    admitsBlocks: false,
    proof: "none",
    refusals: 1,
    reportsChanges: false,
    offersTheRest: true,
    changedInSettings: [],
    together: ["camera", "microphone"],
    settings: browserSettings,
  },
};
