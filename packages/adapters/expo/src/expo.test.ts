import { Iris, permission } from "@priemskiyyy/iris";
import {
  BLOCKED,
  CLOSED,
  createFakeExpo,
  GRANTED,
  REFUSED,
} from "src/createFakeExpo.fixture";
import { expo } from "src/expo";
import type { ExpoKind } from "src/types/ExpoKind";
import type { ExpoResponse } from "src/types/ExpoResponse";
import type { PlatformLike } from "src/types/PlatformLike";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const open = (reply?: ExpoResponse) => {
  const phone = createFakeExpo(reply);
  const adapter = expo(phone);

  return { ...phone, adapter, ...adapter.sources };
};

const ROUGH: ExpoResponse = { ...GRANTED, android: { accuracy: "coarse" } };

const openOnAndroid = (reply: ExpoResponse) => {
  const phone = createFakeExpo(reply);
  const { sources } = expo({ ...phone, platform: { OS: "android" } });

  return { ...phone, ...sources };
};

test("has the kinds that it was given a module for, and no others", () => {
  const phone = createFakeExpo();
  const { camera, photos } = phone.sdk;
  const adapter = expo({ ...phone, sdk: { camera, photos } });

  expect(Object.keys(adapter.sources)).toEqual(["camera", "photos"]);
  expect(Object.keys(expo(phone).sources)).toEqual(Object.keys(phone.sdk));
  expect(adapter.native).toEqual({ camera, photos });
});

test("a module that is not there gives no kind", () => {
  const phone = createFakeExpo();
  const sdk = { camera: phone.sdk.camera };

  // An app without exactOptionalPropertyTypes can do this.
  Object.assign(sdk, { photos: undefined });

  expect(Object.keys(expo({ ...phone, sdk }).sources)).toEqual(["camera"]);
});

test("every module answers for its own kind", async () => {
  const { adapter, prompts, sdk } = open();

  for (const [kind, source] of Object.entries(adapter.sources)) {
    prompts.length = 0;

    expect(await source.read(), kind).toEqual({
      status: "askable",
      proof: "platform",
    });
    expect(await source.ask(), kind).toEqual({ status: "granted" });
    expect(await source.read(), kind).toEqual({ status: "granted" });
    expect(prompts).toEqual([kind]);
  }

  expect(Object.keys(adapter.sources)).toHaveLength(Object.keys(sdk).length);
});

test("a no can be asked again until Expo says that it cannot", async () => {
  const { camera, person } = open(REFUSED);

  expect(await camera.ask()).toEqual({ status: "askable", proof: "platform" });

  person.reply = BLOCKED;

  expect(await camera.ask()).toEqual({ status: "blocked" });
  expect(await camera.read()).toEqual({ status: "blocked" });
});

describe("a block that Expo remembers", () => {
  const refuseForGood = async (platform: PlatformLike) => {
    const phone = createFakeExpo(REFUSED);
    const { camera } = expo({ ...phone, platform }).sources;

    expect(await camera.ask()).toEqual({
      status: "askable",
      proof: "platform",
    });

    phone.person.reply = BLOCKED;

    return { asked: await camera.ask(), read: await camera.read() };
  };

  test("may be old on Android, where somebody can take it back in Settings", async () => {
    expect(await refuseForGood({ OS: "android" })).toEqual({
      asked: { status: "blocked" },
      read: { status: "blocked", proof: "none" },
    });
  });

  test("is a fact on an iPhone", async () => {
    expect(await refuseForGood({ OS: "ios" })).toEqual({
      asked: { status: "blocked" },
      read: { status: "blocked" },
    });
  });

  test("is asked for again by ensure, after somebody chose that in Settings", async () => {
    const phone = createFakeExpo(REFUSED);
    const { camera } = phone.sdk;
    let isTakenBack = false;

    const iris = new Iris({
      permissions: { camera: permission({ reason: "Scan tickets" }) },
      adapter: expo({
        ...phone,
        platform: { OS: "android" },
        sdk: {
          camera: {
            ...camera,
            requestCameraPermissionsAsync: async () => {
              if (isTakenBack) {
                return GRANTED;
              }

              return camera.requestCameraPermissionsAsync();
            },
          },
        },
      }),
    });

    await iris.start();

    const handle = iris.permission("camera");

    expect((await handle.ensure()).status).toBe("askable");

    phone.person.reply = BLOCKED;

    expect((await handle.ensure()).status).toBe("blocked");

    isTakenBack = true;
    await iris.refresh();

    expect(handle.get().status).toBe("blocked");
    expect(await handle.ensure()).toEqual({ status: "granted" });
  });
});

describe("a first prompt that somebody closes on Android", () => {
  const platform: PlatformLike = { OS: "android" };
  const unproven = { status: "askable", proof: "none" };

  test("can be asked for again, of every kind", async () => {
    const phone = createFakeExpo(CLOSED);
    const { sources } = expo({ ...phone, platform });

    for (const [kind, source] of Object.entries(sources)) {
      phone.prompts.length = 0;
      phone.person.reply = CLOSED;

      expect(await source.ask(), kind).toEqual(unproven);
      expect(await source.read(), kind).toEqual(unproven);

      phone.person.reply = GRANTED;

      expect(await source.ask(), kind).toEqual({ status: "granted" });
      expect(await source.read(), kind).toEqual({ status: "granted" });
      expect(phone.prompts).toEqual([kind, kind]);
    }
  });

  test("is refused the next time like any other", async () => {
    const phone = createFakeExpo(CLOSED);
    const { camera } = expo({ ...phone, platform }).sources;

    await camera.ask();
    phone.person.reply = REFUSED;

    expect(await camera.ask()).toEqual({
      status: "askable",
      proof: "platform",
    });
    expect(await camera.read()).toEqual({
      status: "askable",
      proof: "platform",
    });
  });

  test("stays on the screen as something to ask for, also after the app woke up", async () => {
    const phone = createFakeExpo(CLOSED);

    const iris = new Iris({
      permissions: { camera: permission({ reason: "Scan tickets" }) },
      adapter: expo({ ...phone, platform }),
    });

    await iris.start();

    const handle = iris.permission("camera");

    expect((await handle.ensure()).status).toBe("askable");

    phone.turn("active");
    await iris.refresh();

    expect(handle.get().status).toBe("askable");

    phone.person.reply = GRANTED;

    expect(await handle.ensure()).toEqual({ status: "granted" });
    expect(phone.prompts).toEqual(["camera", "camera"]);
  });

  test("leads to Settings when asking did not help twice", async () => {
    const phone = createFakeExpo();
    const { camera } = expo({ ...phone, platform }).sources;

    // Somebody took it away in Settings before the app ever asked, so no prompt opens.
    const request = async () => {
      phone.answers.set("camera", BLOCKED);

      return BLOCKED;
    };

    phone.sdk.camera.requestCameraPermissionsAsync = request;

    expect(await camera.ask()).toEqual(unproven);
    expect(await camera.ask()).toEqual({ status: "blocked" });
    expect(await camera.read()).toEqual({ status: "blocked", proof: "none" });
  });

  test("is not what happened when Expo knew of a block before", async () => {
    const phone = createFakeExpo();
    const { photos } = expo({ ...phone, platform }).sources;

    // One of the two that belong to the photos is blocked, and nobody asked for the other one yet.
    phone.answers.set("photos", {
      status: "undetermined",
      granted: false,
      canAskAgain: false,
    });

    expect(await photos.ask()).toEqual({ status: "blocked" });
  });

  test("is a block on an iPhone, where a prompt cannot be closed", async () => {
    const phone = createFakeExpo(BLOCKED);
    const { camera } = expo({ ...phone, platform: { OS: "ios" } }).sources;

    expect(await camera.ask()).toEqual({ status: "blocked" });
    expect(await camera.read()).toEqual({ status: "blocked" });
  });
});

describe("a prompt right after another one", () => {
  type Late = "tracking" | "backgroundLocation";

  type Away = "inactive" | "background";

  const askWhileAway = async (kind: Late, away: Away) => {
    const { adapter, listeners, prompts, turn } = open();

    turn(away);

    const answer = adapter.sources[kind].ask();

    // Coming back from the background passes through this one.
    turn("inactive");
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    const early = [...prompts];

    turn("active");

    return { answer: await answer, early, prompts, listeners };
  };

  test("waits on an iPhone until the app is in front again", async () => {
    for (const kind of ["tracking", "backgroundLocation"] satisfies Late[]) {
      for (const away of ["inactive", "background"] satisfies Away[]) {
        const { answer, early, listeners, prompts } = await askWhileAway(
          kind,
          away,
        );

        expect(early, `${kind}, ${away}`).toEqual([]);
        expect(answer, `${kind}, ${away}`).toEqual({ status: "granted" });
        expect(prompts).toEqual([kind]);
        expect(listeners.size).toBe(0);
      }
    }
  });

  test("opens at once when nobody knows where the app is", async () => {
    for (const currentState of [null, undefined, "unknown"]) {
      const { appState, prompts, sdk, ...phone } = createFakeExpo();

      const { getCameraPermissionsAsync, requestCameraPermissionsAsync } =
        sdk.camera;

      const { tracking } = expo({
        ...phone,
        appState: { ...appState, currentState },
        sdk: {
          tracking: {
            getTrackingPermissionsAsync: getCameraPermissionsAsync,
            requestTrackingPermissionsAsync: requestCameraPermissionsAsync,
          },
        },
      }).sources;

      expect(await tracking.ask()).toEqual({ status: "granted" });
      expect(prompts).toEqual(["camera"]);
    }
  });

  test("reaches the person when a group asks for both", async () => {
    const phone = createFakeExpo();
    const { location } = phone.sdk;

    const iris = new Iris({
      permissions: {
        location: permission({ reason: "Show what is near" }),
        tracking: permission({ reason: "Show ads that fit" }),
      },
      adapter: expo({
        ...phone,
        sdk: {
          ...phone.sdk,
          location: {
            ...location,
            requestForegroundPermissionsAsync: async () => {
              phone.turn("inactive");

              const answer = await location.requestForegroundPermissionsAsync();

              // The answer is there before the prompt is gone.
              setTimeout(() => phone.turn("active"), 0);

              return answer;
            },
          },
        },
      }),
    });

    await iris.start();

    const group = await iris.group("location", "tracking").ensure();

    expect(phone.prompts).toEqual(["location", "tracking"]);
    expect(group.status).toBe("granted");
  });
});

describe("a prompt of somebody else on Android", () => {
  const message =
    "Android gave no answer. Another prompt was open at the same time, and only one of the two hears what the person says. Expo opens no other prompt until the app is started again.";

  const NO_ANSWER = { code: "NO_ANSWER", message };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const openAndroid = (reply?: ExpoResponse) => {
    const phone = createFakeExpo(reply);

    phone.phone.losesAnswers = true;

    return {
      ...phone,
      ...expo({ ...phone, platform: { OS: "android" } }).sources,
      leaveAndComeBack: async () => {
        await vi.advanceTimersByTimeAsync(0);
        phone.turn("background");
        phone.turn("active");
        await vi.advanceTimersByTimeAsync(5000);
      },
    };
  };

  test.each(["camera", "photos", "backgroundLocation"] satisfies ExpoKind[])(
    "comes first, and ours for the %s opens when it is gone",
    async (kind) => {
      const { listeners, phone, prompts, turn, ...sources } = openAndroid();

      phone.losesAnswers = false;
      turn("background");

      const answer = sources[kind].ask();

      await vi.advanceTimersByTimeAsync(60_000);
      turn("active");
      await vi.advanceTimersByTimeAsync(999);
      expect(prompts).toEqual([]);

      await vi.advanceTimersByTimeAsync(1);

      expect(await answer).toEqual({ status: "granted" });
      expect(prompts).toEqual([kind]);
      expect(listeners.size).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  test("comes first, and so does the one that follows it", async () => {
    const { camera, phone, prompts, turn } = openAndroid();

    phone.losesAnswers = false;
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

  test("comes before the choice of other photos too", async () => {
    const { answers, opened, photos, turn } = openAndroid();

    answers.set("photos", { ...GRANTED, accessPrivileges: "limited" });
    turn("background");

    const answer = photos.change();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(opened).toEqual([]);

    turn("active");
    await vi.advanceTimersByTimeAsync(1000);

    expect(await answer).toEqual({ status: "limited" });
    expect(opened).toEqual(["photos"]);
  });

  test("is not suspected while the answer to ours is on its way", async () => {
    const { answers, camera, sdk, turn } = openAndroid();

    answers.set("camera", REFUSED);
    sdk.camera.requestCameraPermissionsAsync = () =>
      new Promise((resolve) => {
        turn("background");
        turn("active");
        setTimeout(() => resolve(REFUSED), 4900);
      });

    const answer = camera.ask();

    await vi.advanceTimersByTimeAsync(4900);

    expect(await answer).toMatchObject({ status: "askable" });
    expect(vi.getTimerCount()).toBe(0);
  });

  test.each(["camera", "photos"] satisfies ExpoKind[])(
    "took the answer about the %s, and Android knows it all the same",
    async (kind) => {
      const { leaveAndComeBack, listeners, ...sources } = openAndroid();
      const answer = sources[kind].ask();

      await leaveAndComeBack();

      expect(await answer).toEqual({ status: "granted" });
      expect(listeners.size).toBe(0);
    },
  );

  test("took a no, and then nobody can say what the person said", async () => {
    const { camera, leaveAndComeBack, listeners } = openAndroid(REFUSED);
    const answer = expect(camera.ask()).rejects.toMatchObject(NO_ANSWER);

    await leaveAndComeBack();
    await answer;

    expect(listeners.size).toBe(0);
  });

  test("took the answer about another part of the photos", async () => {
    const { answers, leaveAndComeBack, photos, sdk } = openAndroid();
    const limited: ExpoResponse = { ...GRANTED, accessPrivileges: "limited" };

    answers.set("photos", limited);
    sdk.photos.presentPermissionsPicker = () => new Promise<void>(() => {});

    const answer = photos.change();

    await leaveAndComeBack();

    expect(await answer).toEqual({ status: "limited" });
  });

  test("nobody gives up while the prompt is still there", async () => {
    const { camera, leaveAndComeBack, turn } = openAndroid();
    let isOver = false;

    const answer = camera.ask().finally(() => {
      isOver = true;
    });

    await vi.advanceTimersByTimeAsync(0);
    turn("background");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(isOver).toBe(false);

    await leaveAndComeBack();
    expect(await answer).toEqual({ status: "granted" });
  });

  test("leaves Expo without any prompt after that, and nobody waits for one", async () => {
    const { camera, listeners, sdk } = openAndroid();

    // Expo still waits for the answer before, and puts this request behind it.
    sdk.camera.requestCameraPermissionsAsync = () =>
      new Promise<ExpoResponse>(() => {});

    const answer = expect(camera.ask()).rejects.toMatchObject(NO_ANSWER);

    await vi.advanceTimersByTimeAsync(5000);
    await answer;

    expect(listeners.size).toBe(0);
  });
});

describe("a part", () => {
  test("of the photos and of the contacts is chosen with a picker", async () => {
    const { photos, contacts, opened } = open({
      ...GRANTED,
      accessPrivileges: "limited",
    });

    for (const source of [photos, contacts]) {
      expect(await source.ask()).toEqual({ status: "limited" });
      expect(await source.read()).toEqual({ status: "limited" });
      expect(await source.change()).toEqual({ status: "limited" });
    }

    expect(opened).toEqual(["photos", "contacts"]);
  });

  test("of the photos is never about music", async () => {
    const { photos, wanted } = open({
      ...GRANTED,
      accessPrivileges: "limited",
    });

    await photos.read();
    await photos.ask();
    await photos.change();

    expect(new Set(wanted.flat())).toEqual(new Set(["photo", "video"]));
  });

  test("of the photos works in an app that has no videos", async () => {
    const { manifest, opened, photos, wanted } = open({
      ...GRANTED,
      accessPrivileges: "limited",
    });

    manifest.media = ["photo"];

    expect((await photos.read()).status).toBe("askable");
    expect(await photos.ask()).toEqual({ status: "limited" });
    expect(await photos.change()).toEqual({ status: "limited" });
    expect(new Set(wanted.flat())).toEqual(new Set(["photo"]));
    expect(opened).toEqual(["photos"]);
  });

  test("an app that names no photos hears so", async () => {
    const { manifest, photos } = open(GRANTED);

    manifest.media = [];

    await expect(photos.ask()).rejects.toThrow("not declared");
  });

  test("is nothing when nothing of it was granted", async () => {
    const { photos } = open({ ...BLOCKED, accessPrivileges: "none" });

    expect(await photos.ask()).toEqual({ status: "blocked" });
  });

  test("is all when everything of it was granted", async () => {
    const { photos } = open({ ...GRANTED, accessPrivileges: "all" });

    expect(await photos.ask()).toEqual({ status: "granted" });
  });

  test("of the location becomes exact on Android with another prompt", async () => {
    const { location, opened, person, prompts } = openOnAndroid(ROUGH);

    expect(await location.ask()).toEqual({ status: "limited" });

    person.reply = { ...GRANTED, android: { accuracy: "fine" } };

    expect(await location.change()).toEqual({ status: "granted" });
    expect(prompts).toEqual(["location", "location"]);
    expect(opened).toEqual([]);
  });

  test("of the location that somebody kept on Android becomes exact in Settings", async () => {
    const { location, opened, prompts } = openOnAndroid(ROUGH);

    await location.ask();

    expect(await location.change()).toEqual({ status: "limited" });
    expect(prompts).toEqual(["location", "location"]);
    expect(opened).toEqual([]);

    expect(await location.change()).toEqual({ status: "limited" });
    expect(prompts).toHaveLength(2);
    expect(opened).toEqual(["settings"]);
  });

  test("of the location becomes exact on an iPhone only in Settings", async () => {
    const { answers, location, opened, prompts } = open({
      ...GRANTED,
      ios: { accuracy: "reduced" },
    });

    expect(await location.ask()).toEqual({ status: "limited" });
    expect(await location.change()).toEqual({ status: "limited" });
    expect(prompts).toEqual(["location"]);
    expect(opened).toEqual(["settings"]);

    answers.set("location", { ...GRANTED, ios: { accuracy: "full" } });

    expect(await location.read()).toEqual({ status: "granted" });
  });

  test("of the location is enough for the background", async () => {
    const { backgroundLocation } = open({
      ...GRANTED,
      android: { accuracy: "coarse" },
    });

    expect(await backgroundLocation.ask()).toEqual({ status: "granted" });
  });
});

describe("a kind that this phone does not have", () => {
  const unavailable = Object.assign(
    new Error("Calendar.getRemindersPermissions is not available on android"),
    { code: "ERR_UNAVAILABLE" },
  );

  test("is not there, as reminders on Android", async () => {
    const { broken, reminders } = open();

    broken.set("reminders", unavailable);

    expect(await reminders.read()).toEqual({ status: "unavailable" });
    expect(await reminders.ask()).toEqual({ status: "unavailable" });
  });

  test("any other error is for the one who builds the app", async () => {
    const { backgroundLocation, broken } = open();

    broken.set(
      "backgroundLocation",
      new Error("ACCESS_BACKGROUND_LOCATION is not in the manifest."),
    );

    await expect(backgroundLocation.read()).rejects.toThrow("manifest");
    await expect(backgroundLocation.ask()).rejects.toThrow("manifest");
  });
});

test("works with an Iris", async () => {
  const phone = createFakeExpo();

  const iris = new Iris({
    permissions: {
      camera: permission({ reason: "Scan tickets" }),
      photos: permission({ reason: "Show your gallery" }),
    },
    adapter: expo(phone),
  });

  expect((await iris.group("camera", "photos").ensure()).status).toBe(
    "granted",
  );
  expect(phone.prompts).toEqual(["camera", "photos"]);
  expect(iris.native).toBe(phone.sdk);
});

test("only coming back to the app is a reason to look", () => {
  const { adapter, turn } = open();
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
  const { adapter, opened } = open();
  const { settings } = adapter;

  if (settings.kind !== "open") {
    throw new Error("A phone can open its Settings.");
  }

  await settings.open();

  expect(opened).toEqual(["settings"]);
});

test("a browser is refused, because expo-audio opens a prompt there when it is only read", () => {
  const phone = createFakeExpo();

  for (const platform of [
    { OS: "web" },
    { OS: "windows" },
    { OS: "macos" },
  ] satisfies PlatformLike[]) {
    expect(() => expo({ ...phone, platform })).toThrow(
      `expo() runs on iOS and Android, and not on ${platform.OS}.`,
    );
  }
});
