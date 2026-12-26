import type { Requirement } from "src/types/internal/Requirement";

const ANDROID_10 = 29;
const ANDROID_12 = 31;
const ANDROID_13 = 33;

type Changing =
  | "location"
  | "backgroundLocation"
  | "photos"
  | "savePhotos"
  | "motion"
  | "bluetooth";

/** The location, with the exact place as the whole. */
const LOCATION: Requirement = {
  rule: "whole or part",
  whole: "android.permission.ACCESS_FINE_LOCATION",
  part: "android.permission.ACCESS_COARSE_LOCATION",
};

/** Android 13 has no part yet, and the SDK says so without a prompt. */
const getPhotos = (version: number): Requirement => {
  if (version >= ANDROID_13) {
    return {
      rule: "whole or part",
      whole: "android.permission.READ_MEDIA_IMAGES",
      part: "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
      also: "android.permission.READ_MEDIA_VIDEO",
    };
  }

  return { rule: "all", names: ["android.permission.READ_EXTERNAL_STORAGE"] };
};

/** Before Android 12 whoever looks for Bluetooth devices needs the exact place. */
const getBluetooth = (version: number): Requirement => {
  if (version >= ANDROID_12) {
    return {
      rule: "all",
      names: [
        "android.permission.BLUETOOTH_SCAN",
        "android.permission.BLUETOOTH_CONNECT",
      ],
    };
  }

  return { rule: "all", names: ["android.permission.ACCESS_FINE_LOCATION"] };
};

/**
 * What Android asks for depends on its version. The SDK says "unavailable" for
 * a name that this Android does not know yet, which is not what a person means
 * by it.
 */
export const getAndroidRequirements = (
  version: number,
): Record<Changing, Requirement> => {
  const always = {
    location: LOCATION,
    photos: getPhotos(version),
    bluetooth: getBluetooth(version),
  };

  if (version >= ANDROID_10) {
    return {
      ...always,
      backgroundLocation: {
        rule: "all",
        names: ["android.permission.ACCESS_BACKGROUND_LOCATION"],
      },
      savePhotos: { rule: "nothing" },
      motion: {
        rule: "all",
        names: ["android.permission.ACTIVITY_RECOGNITION"],
      },
    };
  }

  return {
    ...always,
    // The location was for the background too.
    backgroundLocation: LOCATION,
    savePhotos: {
      rule: "all",
      names: ["android.permission.WRITE_EXTERNAL_STORAGE"],
    },
    motion: { rule: "nothing" },
  };
};
