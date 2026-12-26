import { getNativeConfig } from "src/utils/getNativeConfig";
import { permissions } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { expect, test } from "vitest";

test("the reason of the screen is the reason of the prompt", () => {
  expect(getNativeConfig(permissions)).toEqual({
    ios: {
      infoPlist: {
        NSCameraUsageDescription: "Scan tickets",
        NSMicrophoneUsageDescription: "Record the talk",
      },
    },
    android: {
      permissions: [
        "android.permission.CAMERA",
        "android.permission.RECORD_AUDIO",
      ],
    },
  });
});

test("speech listens to the microphone on Android, and names it once", () => {
  const speech = permission({ reason: "Write down what you say" });

  expect(getNativeConfig({ speech }).android.permissions).toEqual([
    "android.permission.RECORD_AUDIO",
  ]);
  expect(
    getNativeConfig({ speech, ...permissions }).android.permissions,
  ).toEqual(["android.permission.RECORD_AUDIO", "android.permission.CAMERA"]);
});

test("an iPhone before iOS 17 has other names for the calendar and the reminders", () => {
  const calendar = permission({ reason: "Add the talk" });
  const reminders = permission({ reason: "Remind you of it" });

  expect(getNativeConfig({ calendar, reminders }).ios.infoPlist).toEqual({
    NSCalendarsFullAccessUsageDescription: "Add the talk",
    NSCalendarsUsageDescription: "Add the talk",
    NSRemindersFullAccessUsageDescription: "Remind you of it",
    NSRemindersUsageDescription: "Remind you of it",
  });
});

test("photos need no videos, which Google Play lets only few apps read", () => {
  const photos = permission({ reason: "Show your gallery" });

  expect(getNativeConfig({ photos }).android.permissions).toEqual([
    "android.permission.READ_MEDIA_IMAGES",
    "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
  ]);
});

test("a kind of your own says nothing, because Iris does not know what it needs", () => {
  const health = permission({ reason: "Count your steps" });

  expect(getNativeConfig({ health, toString: health })).toEqual({
    ios: { infoPlist: {} },
    android: { permissions: [] },
  });
});
