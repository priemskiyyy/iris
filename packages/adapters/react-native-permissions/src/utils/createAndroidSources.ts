import type { AppStateLike } from "@priemskiyyy/iris";
import type { Requirement } from "src/types/internal/Requirement";
import type { Sources } from "src/types/internal/Sources";
import type { PermissionName } from "src/types/PermissionName";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { createAccuracyChange } from "src/utils/createAccuracyChange";
import { createAndroidReader } from "src/utils/createAndroidReader";
import { createPartialSource } from "src/utils/createPartialSource";
import { createSource } from "src/utils/createSource";
import { getAndroidRequirements } from "src/utils/getAndroidRequirements";

export const createAndroidSources = (
  sdk: ReactNativePermissions,
  { version, appState }: { version: number; appState: AppStateLike },
): Sources => {
  const requirements = getAndroidRequirements(version);

  const createReader = (requirement: Requirement) =>
    createAndroidReader(sdk, requirement, appState);

  const createFrom = (requirement: Requirement) =>
    createSource(createReader(requirement), "none");

  const create = (...names: PermissionName[]) =>
    createFrom({ rule: "all", names });

  /** Android shows the prompt again to somebody who allowed a part. */
  const createPartial = (requirement: Requirement) => {
    const reader = createReader(requirement);

    return createPartialSource({ ...reader, change: reader.ask }, "none");
  };

  const accuracy = createReader(requirements.location);

  return {
    camera: create("android.permission.CAMERA"),
    microphone: create("android.permission.RECORD_AUDIO"),
    location: createPartialSource(
      {
        ...accuracy,
        change: createAccuracyChange({
          ask: accuracy.ask,
          openSettings: () => sdk.openSettings(),
        }),
      },
      "none",
    ),
    backgroundLocation: createFrom(requirements.backgroundLocation),
    photos: createPartial(requirements.photos),
    savePhotos: createFrom(requirements.savePhotos),
    contacts: createPartial({
      rule: "all",
      names: ["android.permission.READ_CONTACTS"],
    }),
    calendar: create(
      "android.permission.READ_CALENDAR",
      "android.permission.WRITE_CALENDAR",
    ),
    reminders: createFrom({ rule: "impossible" }),
    motion: createFrom(requirements.motion),
    speech: create("android.permission.RECORD_AUDIO"),
    bluetooth: createFrom(requirements.bluetooth),
    tracking: createFrom({ rule: "nothing" }),
    faceId: createFrom({ rule: "nothing" }),
  };
};
