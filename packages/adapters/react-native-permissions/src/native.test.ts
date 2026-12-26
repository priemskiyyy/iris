import { Iris, permission } from "@priemskiyyy/iris";
import type { Kind } from "@priemskiyyy/iris";
import { createFakePhone } from "src/createFakePhone.fixture";
import { native } from "src/native";
import type { Status } from "src/types/internal/Status";
import type { PermissionName } from "src/types/PermissionName";
import type { PlatformLike } from "src/types/PlatformLike";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const IOS: PlatformLike = { OS: "ios", Version: "26.1" };

const android = (version: number): PlatformLike => ({
  OS: "android",
  Version: version,
});

const open = (options: Parameters<typeof createFakePhone>[0]) => {
  const phone = createFakePhone(options);

  return { ...phone, adapter: native(phone), ...native(phone).sources };
};

type Shown = PermissionName[] | "nothing to ask" | "not there";

/** What the person is asked for when an app wants this, on a phone that is new. */
const show = async (platform: PlatformLike, kind: Kind): Promise<Shown> => {
  const { adapter, prompts } = open({ platform });
  const { status } = await adapter.sources[kind].ask();

  const [names = []] = prompts;

  expect(prompts.length).toBeLessThanOrEqual(1);

  if (status === "unavailable") {
    return "not there";
  }

  expect(status).toBe("granted");
  expect((await adapter.sources[kind].read()).status).toBe("granted");

  if (names.length === 0) {
    return "nothing to ask";
  }

  return names;
};

const KINDS: Kind[] = [
  "camera",
  "microphone",
  "location",
  "backgroundLocation",
  "photos",
  "savePhotos",
  "contacts",
  "calendar",
  "reminders",
  "motion",
  "speech",
  "bluetooth",
  "tracking",
  "faceId",
];

const showAll = async (platform: PlatformLike) => {
  const shown: { [kind: string]: Shown } = {};

  for (const kind of KINDS) {
    shown[kind] = await show(platform, kind);
  }

  return shown;
};

const modern: Record<Kind, Shown> = {
  camera: ["android.permission.CAMERA"],
  microphone: ["android.permission.RECORD_AUDIO"],
  location: [
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.ACCESS_COARSE_LOCATION",
  ],
  backgroundLocation: ["android.permission.ACCESS_BACKGROUND_LOCATION"],
  photos: [
    "android.permission.READ_MEDIA_IMAGES",
    "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
    "android.permission.READ_MEDIA_VIDEO",
  ],
  savePhotos: "nothing to ask",
  contacts: ["android.permission.READ_CONTACTS"],
  calendar: [
    "android.permission.READ_CALENDAR",
    "android.permission.WRITE_CALENDAR",
  ],
  reminders: "not there",
  motion: ["android.permission.ACTIVITY_RECOGNITION"],
  speech: ["android.permission.RECORD_AUDIO"],
  bluetooth: [
    "android.permission.BLUETOOTH_SCAN",
    "android.permission.BLUETOOTH_CONNECT",
  ],
  tracking: "nothing to ask",
  faceId: "nothing to ask",
};

describe("what the person is asked for", () => {
  test("on an iPhone", async () => {
    expect(await showAll(IOS)).toEqual({
      camera: ["ios.permission.CAMERA"],
      microphone: ["ios.permission.MICROPHONE"],
      location: ["ios.permission.LOCATION_WHEN_IN_USE"],
      backgroundLocation: ["ios.permission.LOCATION_ALWAYS"],
      photos: ["ios.permission.PHOTO_LIBRARY"],
      savePhotos: ["ios.permission.PHOTO_LIBRARY_ADD_ONLY"],
      contacts: ["ios.permission.CONTACTS"],
      calendar: ["ios.permission.CALENDARS"],
      reminders: ["ios.permission.REMINDERS"],
      motion: ["ios.permission.MOTION"],
      speech: ["ios.permission.SPEECH_RECOGNITION"],
      bluetooth: ["ios.permission.BLUETOOTH"],
      tracking: ["ios.permission.APP_TRACKING_TRANSPARENCY"],
      faceId: ["ios.permission.FACE_ID"],
    });
  });

  test("on Android 14 and later", async () => {
    expect(await showAll(android(34))).toEqual(modern);
    expect(await showAll(android(36))).toEqual(modern);
  });

  test("on Android 13, where nobody can pick single photos", async () => {
    expect(await showAll(android(33))).toEqual({
      ...modern,
      photos: [
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_MEDIA_VIDEO",
      ],
    });
  });

  test("on Android 12, where photos are files", async () => {
    const files = {
      ...modern,
      photos: ["android.permission.READ_EXTERNAL_STORAGE"],
    };

    expect(await showAll(android(32))).toEqual(files);
    expect(await showAll(android(31))).toEqual(files);
  });

  test("on Android 11 and 10, where looking for Bluetooth tells the place", async () => {
    const older = {
      ...modern,
      photos: ["android.permission.READ_EXTERNAL_STORAGE"],
      bluetooth: ["android.permission.ACCESS_FINE_LOCATION"],
    };

    expect(await showAll(android(30))).toEqual(older);
    expect(await showAll(android(29))).toEqual(older);
  });

  test("on Android 9, where the location is allowed in the background too", async () => {
    expect(await showAll(android(28))).toEqual({
      ...modern,
      photos: ["android.permission.READ_EXTERNAL_STORAGE"],
      savePhotos: ["android.permission.WRITE_EXTERNAL_STORAGE"],
      bluetooth: ["android.permission.ACCESS_FINE_LOCATION"],
      motion: "nothing to ask",
      backgroundLocation: [
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_COARSE_LOCATION",
      ],
    });
  });
});

describe("an iPhone", () => {
  test("says all it knows without a prompt", async () => {
    const { camera, microphone, contacts, motion, prompts } = open({
      platform: IOS,
      statuses: {
        "ios.permission.MICROPHONE": "blocked",
        "ios.permission.CONTACTS": "limited",
        "ios.permission.MOTION": "unavailable",
      },
    });

    expect(await camera.read()).toEqual({
      status: "askable",
      proof: "platform",
    });
    expect(await microphone.read()).toEqual({ status: "blocked" });
    expect(await contacts.read()).toEqual({ status: "limited" });
    expect(await motion.read()).toEqual({ status: "unavailable" });
    expect(prompts).toEqual([]);
  });

  test("picks other photos and other contacts", async () => {
    const { photos, contacts, opened } = open({
      platform: IOS,
      reply: "allow a part",
    });

    expect(await photos.ask()).toEqual({ status: "limited" });
    expect(await photos.change()).toEqual({ status: "limited" });
    expect(await contacts.ask()).toEqual({ status: "limited" });
    expect(await contacts.change()).toEqual({ status: "limited" });
    expect(opened).toEqual([
      "ios.permission.PHOTO_LIBRARY",
      "ios.permission.CONTACTS",
    ]);
  });

  test("a block of the location in the background may be old, because the SDK blocks it after the first prompt", async () => {
    const { adapter } = open({
      platform: IOS,
      statuses: {
        "ios.permission.LOCATION_ALWAYS": "blocked",
        "ios.permission.CAMERA": "blocked",
      },
    });

    const { backgroundLocation, camera } = adapter.sources;

    expect(await backgroundLocation.read()).toEqual({
      status: "blocked",
      proof: "none",
    });

    expect(await camera.read()).toEqual({ status: "blocked" });
  });

  test("ensure asks again for the location in the background, also after a block", async () => {
    const phone = createFakePhone({
      platform: IOS,
      statuses: {
        "ios.permission.LOCATION_WHEN_IN_USE": "granted",
        "ios.permission.LOCATION_ALWAYS": "blocked",
      },
    });

    const request = vi.fn(async (): Promise<Status> => "granted");

    const iris = new Iris({
      permissions: {
        location: permission({ reason: "Show the way to the door" }),
        backgroundLocation: permission({ reason: "Open the door" }),
      },
      adapter: native({ ...phone, sdk: { ...phone.sdk, request } }),
    });

    await iris.start();

    const permissionInBackground = iris.permission("backgroundLocation");

    expect(permissionInBackground.get().status).toBe("blocked");
    expect((await permissionInBackground.ensure()).status).toBe("granted");
    expect(request).toHaveBeenCalledOnce();
  });

  test("an approximate location is a part, and only Settings can change it", async () => {
    const { location, opened, person, prompts } = open({
      platform: IOS,
      accuracy: "reduced",
    });

    expect(await location.ask()).toEqual({ status: "limited" });
    expect(await location.read()).toEqual({ status: "limited" });
    expect(await location.change()).toEqual({ status: "limited" });
    expect(opened).toEqual(["settings"]);
    expect(prompts).toHaveLength(1);

    person.accuracy = "full";

    expect(await location.read()).toEqual({ status: "granted" });
  });

  test("without the handler for the accuracy a location is allowed, and nobody knows how exactly", async () => {
    const { adapter, phone } = open({ platform: IOS, accuracy: "reduced" });
    const { location } = adapter.sources;

    phone.hasAccuracy = false;

    expect(await location.ask()).toEqual({ status: "granted" });
    expect(await location.read()).toEqual({ status: "granted" });
  });

  test("anything else that goes wrong with the accuracy is not hidden", async () => {
    const { sdk, ...phone } = createFakePhone({ platform: IOS });

    const { location } = native({
      ...phone,
      sdk: {
        ...sdk,
        checkLocationAccuracy: async () => {
          throw new Error("something else");
        },
      },
    }).sources;

    await expect(location.ask()).rejects.toThrow("something else");
  });

  test("a yes to Bluetooth is a yes while it is switched off", async () => {
    const { adapter, phone } = open({ platform: IOS });
    const { bluetooth } = adapter.sources;

    phone.isBluetoothOn = false;

    expect(await bluetooth.ask()).toEqual({ status: "granted" });

    const other = open({ platform: IOS, reply: "refuse" });

    other.phone.isBluetoothOn = false;
    expect(await other.adapter.sources.bluetooth.ask()).toEqual({
      status: "blocked",
    });
  });

  test("a location that was refused is not asked how accurate it is", async () => {
    const { location } = open({ platform: IOS, reply: "refuse" });

    expect((await location.read()).status).toBe("askable");
    expect(await location.ask()).toEqual({ status: "blocked" });
    expect(await location.read()).toEqual({ status: "blocked" });
  });
});

describe("Android", () => {
  test("admits a block only once it is asked", async () => {
    const { camera, prompts } = open({
      platform: android(36),
      statuses: { "android.permission.CAMERA": "blocked" },
    });

    expect(await camera.read()).toEqual({ status: "askable", proof: "none" });
    expect(await camera.ask()).toEqual({ status: "blocked" });
    expect(await camera.read()).toEqual({ status: "askable", proof: "none" });
    expect(prompts).toEqual([]);
  });

  test.each([28, 33, 36])(
    "version %i is never sure that it can still ask",
    async (version) => {
      const { adapter } = open({ platform: android(version) });

      const answers = await Promise.all(
        Object.values(adapter.sources).map((source) => source.read()),
      );

      const askable = answers.filter(({ status }) => status === "askable");

      expect(askable.length).toBeGreaterThan(8);

      for (const answer of askable) {
        expect(answer).toEqual({ status: "askable", proof: "none" });
      }
    },
  );

  test("asks a second time after the first no, and then no more", async () => {
    const { camera } = open({ platform: android(36), reply: "refuse" });

    expect(await camera.ask()).toEqual({ status: "askable", proof: "none" });
    expect(await camera.ask()).toEqual({ status: "blocked" });
  });

  test("a first prompt that somebody closes reads as a block, and ensure asks again", async () => {
    const phone = createFakePhone({ platform: android(36), reply: "close" });

    const iris = new Iris({
      permissions: { camera: permission({ reason: "Scan tickets" }) },
      adapter: native(phone),
    });

    await iris.start();

    const handle = iris.permission("camera");

    expect((await handle.ensure()).status).toBe("blocked");

    phone.turn("active");
    await iris.refresh();

    expect(handle.get().status).toBe("blocked");

    phone.person.reply = "allow";

    expect(await handle.ensure()).toEqual({ status: "granted" });
    expect(phone.prompts).toHaveLength(2);
  });

  test("a later prompt that somebody closes changes nothing", async () => {
    const { camera, person, prompts } = open({
      platform: android(36),
      reply: "refuse",
    });

    await camera.ask();
    person.reply = "close";

    expect(await camera.ask()).toEqual({ status: "askable", proof: "none" });
    expect(await camera.ask()).toEqual({ status: "askable", proof: "none" });
    expect(prompts).toHaveLength(3);
  });

  test("a part of the photos and an approximate location are read as a part", async () => {
    const { photos, location, prompts } = open({
      platform: android(36),
      reply: "allow a part",
    });

    for (const source of [photos, location]) {
      expect(await source.ask()).toEqual({ status: "limited" });
      expect(await source.read()).toEqual({ status: "limited" });
    }

    expect(prompts).toHaveLength(2);
  });

  test("changing a part asks again", async () => {
    const { photos, location, person, prompts } = open({
      platform: android(36),
      reply: "allow a part",
    });

    await photos.ask();
    await location.ask();
    person.reply = "allow";

    expect(await photos.change()).toEqual({ status: "granted" });
    expect(await location.change()).toEqual({ status: "granted" });
    expect(prompts.slice(2)).toEqual([
      [
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_MEDIA_VIDEO",
      ],
      ["android.permission.ACCESS_FINE_LOCATION"],
    ]);
  });

  test("an approximate location that somebody kept is changed in Settings", async () => {
    const { location, opened, prompts } = open({
      platform: android(36),
      reply: "allow a part",
    });

    await location.ask();

    expect(await location.change()).toEqual({ status: "limited" });
    expect(prompts).toHaveLength(2);
    expect(opened).toEqual([]);

    expect(await location.change()).toEqual({ status: "limited" });
    expect(prompts).toHaveLength(2);
    expect(opened).toEqual(["settings"]);
  });

  test("an app that names no videos is asked for its photos alone", async () => {
    const { phone, photos, prompts } = open({ platform: android(36) });

    phone.unnamed = ["android.permission.READ_MEDIA_VIDEO"];

    expect(await photos.ask()).toEqual({ status: "granted" });
    expect(await photos.read()).toEqual({ status: "granted" });
    expect(prompts).toEqual([
      [
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
      ],
    ]);
  });

  test("a no to the whole and to the part is a no", async () => {
    const { location } = open({ platform: android(36), reply: "refuse" });

    expect((await location.ask()).status).toBe("askable");
    expect((await location.ask()).status).toBe("blocked");
  });

  test("a calendar has to be read and written", async () => {
    const readCalendar = async (read: Status, write: Status) => {
      const { calendar } = open({
        platform: android(36),
        statuses: {
          "android.permission.READ_CALENDAR": read,
          "android.permission.WRITE_CALENDAR": write,
        },
      });

      const { status } = await calendar.read();

      return status;
    };

    expect(await readCalendar("granted", "granted")).toBe("granted");
    expect(await readCalendar("granted", "denied")).toBe("askable");
    expect(await readCalendar("denied", "granted")).toBe("askable");
    expect(await readCalendar("granted", "unavailable")).toBe("unavailable");
  });

  test("one block of several is a block", async () => {
    const { calendar } = open({
      platform: android(36),
      reply: "refuse",
      statuses: { "android.permission.READ_CALENDAR": "blocked" },
    });

    expect((await calendar.ask()).status).toBe("blocked");
  });

  test("before Android 10 an approximate location is enough for the background", async () => {
    const { backgroundLocation } = open({
      platform: android(28),
      statuses: { "android.permission.ACCESS_COARSE_LOCATION": "granted" },
    });

    expect(await backgroundLocation.read()).toEqual({ status: "granted" });
  });

  test("before Android 10 a location that is refused is refused for the background", async () => {
    const { backgroundLocation } = open({
      platform: android(28),
      reply: "refuse",
    });

    expect((await backgroundLocation.ask()).status).toBe("askable");
    expect((await backgroundLocation.ask()).status).toBe("blocked");
  });
});

describe("a prompt of somebody else on Android", () => {
  const message =
    "Android gave no answer. Another prompt was open at the same time, and only one of the two hears what the person says.";

  const NO_ANSWER = { code: "NO_ANSWER", message };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const openAndroid = () => open({ platform: android(36) });

  test("comes first, and ours opens when it is gone", async () => {
    const { camera, prompts, turn, listeners } = openAndroid();

    turn("background");

    const answer = camera.ask();

    await vi.advanceTimersByTimeAsync(60_000);
    turn("active");
    // Android hands out the answer to the other prompt only now.
    await vi.advanceTimersByTimeAsync(999);
    expect(prompts).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);

    expect(await answer).toEqual({ status: "granted" });
    expect(prompts).toEqual([["android.permission.CAMERA"]]);
    expect(listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  test("comes first, and so does the one that follows it", async () => {
    const { camera, prompts, turn } = openAndroid();

    turn("background");

    const answer = camera.ask();

    await vi.advanceTimersByTimeAsync(0);
    turn("active");
    await vi.advanceTimersByTimeAsync(900);
    turn("background");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(prompts).toEqual([]);

    turn("active");
    await vi.advanceTimersByTimeAsync(1000);

    expect(await answer).toEqual({ status: "granted" });
  });

  test("is not suspected while a busy phone has not opened ours yet", async () => {
    const { camera, sdk } = openAndroid();

    sdk.request = () =>
      new Promise((resolve) => {
        setTimeout(() => resolve("denied"), 60_000);
      });

    const answer = camera.ask();

    await vi.advanceTimersByTimeAsync(60_000);

    expect(await answer).toMatchObject({ status: "askable" });
  });

  test("is not suspected while the answer to ours is on its way", async () => {
    const { camera, sdk, turn } = openAndroid();

    sdk.request = () =>
      new Promise((resolve) => {
        turn("background");
        turn("active");
        setTimeout(() => resolve("blocked"), 4900);
      });

    const answer = camera.ask();

    await vi.advanceTimersByTimeAsync(4900);

    expect(await answer).toMatchObject({ status: "blocked" });
    expect(vi.getTimerCount()).toBe(0);
  });

  test.each(["camera", "photos", "calendar"] satisfies Kind[])(
    "took the answer about the %s, and Android knows it all the same",
    async (kind) => {
      const { adapter, phone, turn, listeners } = openAndroid();

      phone.losesAnswers = true;

      const answer = adapter.sources[kind].ask();

      await vi.advanceTimersByTimeAsync(0);
      turn("background");
      turn("active");
      await vi.advanceTimersByTimeAsync(5000);

      expect(await answer).toEqual({ status: "granted" });
      expect(listeners.size).toBe(0);
    },
  );

  test("took a no, and then nobody can say what the person said", async () => {
    const { camera, person, phone, turn, listeners } = openAndroid();

    phone.losesAnswers = true;
    person.reply = "refuse";

    const answer = expect(camera.ask()).rejects.toMatchObject(NO_ANSWER);

    await vi.advanceTimersByTimeAsync(0);
    turn("background");
    turn("active");
    await vi.advanceTimersByTimeAsync(5000);
    await answer;

    expect(listeners.size).toBe(0);
  });

  test("is no yes to ours", async () => {
    const { camera, phone } = openAndroid();

    phone.hearsOthers = true;

    await expect(camera.ask()).rejects.toMatchObject(NO_ANSWER);
  });

  test("nobody gives up while the prompt is still there", async () => {
    const { camera, phone, turn } = openAndroid();
    let isOver = false;

    phone.losesAnswers = true;

    const answer = camera.ask().finally(() => {
      isOver = true;
    });

    await vi.advanceTimersByTimeAsync(4000);
    turn("background");
    await vi.advanceTimersByTimeAsync(60_000);
    // Android starts the app again under the prompt, for example after the font size changed.
    turn("active");
    await vi.advanceTimersByTimeAsync(4000);
    turn("background");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(isOver).toBe(false);

    turn("active");
    await vi.advanceTimersByTimeAsync(5000);
    expect(await answer).toEqual({ status: "granted" });
  });

  test("the prompt for the exact location waits for its turn too", async () => {
    const { location, prompts, turn } = open({
      platform: android(36),
      statuses: { "android.permission.ACCESS_COARSE_LOCATION": "granted" },
    });

    turn("background");

    const answer = location.change?.();

    await vi.advanceTimersByTimeAsync(0);
    expect(prompts).toEqual([]);

    turn("active");
    await vi.advanceTimersByTimeAsync(1000);

    expect(await answer).toEqual({ status: "granted" });
  });
});

test("Face ID waits until the prompt before it is gone, or it takes its end for a yes", async () => {
  const { faceId, camera, prompts, turn } = open({ platform: IOS });

  turn("inactive");

  const answer = faceId.ask();

  await camera.ask();
  // Somebody can leave the app from here, and that is no end of the prompt.
  turn("background");
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(prompts).toEqual([["ios.permission.CAMERA"]]);

  turn("active");

  expect(await answer).toEqual({ status: "granted" });
  expect(prompts).toEqual([
    ["ios.permission.CAMERA"],
    ["ios.permission.FACE_ID"],
  ]);
});

test("the location and the background are two prompts, in that order", async () => {
  const phone = createFakePhone({ platform: android(36) });

  const iris = new Iris({
    permissions: {
      location: permission({ reason: "Show the map" }),
      backgroundLocation: permission({ reason: "Record your run" }),
    },
    adapter: native(phone),
  });

  expect((await iris.permission("backgroundLocation").ensure()).status).toBe(
    "granted",
  );
  expect(phone.prompts).toEqual([
    [
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
    ],
    ["android.permission.ACCESS_BACKGROUND_LOCATION"],
  ]);
});

test("only coming back to the app is a reason to look", () => {
  const { adapter, turn } = open({ platform: IOS });
  const reasons: string[] = [];

  const stop = adapter.watch((reason) => {
    reasons.push(reason);
  });

  turn("inactive");
  turn("background");

  expect(reasons).toEqual([]);

  turn("active");

  expect(reasons).toEqual(["returned"]);

  stop();
});

test("a block leads to the Settings of the app", async () => {
  const { adapter, opened, sdk } = open({ platform: IOS });
  const { settings } = adapter;

  if (settings.kind !== "open") {
    throw new Error("A phone can open its Settings.");
  }

  await settings.open();

  expect(opened).toEqual(["settings"]);
  expect(adapter.native).toBe(sdk);
});

test("only a phone has this SDK", () => {
  const { sdk, appState } = createFakePhone({ platform: IOS });

  for (const platform of [
    { OS: "web", Version: "1" },
    { OS: "windows", Version: 10 },
    { OS: "macos", Version: "26" },
  ] satisfies PlatformLike[]) {
    expect(() => native({ sdk, appState, platform })).toThrow(
      `native() runs on iOS and Android, and not on ${platform.OS}. For a page there is browser() from @priemskiyyy/iris-browser.`,
    );
  }
});
