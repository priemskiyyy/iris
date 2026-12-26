import { Iris, permission } from "@priemskiyyy/iris";
import type {
  Permission,
  PermissionHandle,
  Group,
  GroupHandle,
} from "@priemskiyyy/iris";
import { browser } from "src/browser";
import { createFakeBrowser } from "src/createFakeBrowser.fixture";
import type { Browser } from "src/types/Browser";
import { reportError } from "src/utils/common/reportError";
import { describe, expect, test } from "vitest";

const settle = async () => {
  for (let index = 0; index < 30; index += 1) {
    await Promise.resolve();
  }
};

const open = async (host: Browser) => {
  const iris = new Iris({
    permissions: {
      camera: permission({ reason: "Show you in the call" }),
      microphone: permission({ reason: "Let the others hear you" }),
      location: permission({ reason: "Show the map" }),
      photos: permission({ reason: "Show your gallery" }),
    },
    adapter: browser(host),
  });

  await iris.start();

  return {
    iris,
    camera: iris.permission("camera"),
    microphone: iris.permission("microphone"),
    location: iris.permission("location"),
    call: iris.group("camera", "microphone"),
  };
};

const tap = (
  handle: PermissionHandle | GroupHandle,
): Promise<Permission | Group> => {
  const state = handle.get();

  if (state.status !== "askable") {
    throw new Error(`There is no button to tap: ${state.status}.`);
  }

  return state.ask();
};

test("React Native has no page, and the message names what a phone needs", () => {
  expect(() =>
    browser({
      navigator: { product: "ReactNative" },
    }),
  ).toThrow(
    "browser() runs in a page, and not in React Native. For a phone there is expo() from @priemskiyyy/iris-expo and native() from @priemskiyyy/iris-react-native-permissions.",
  );
});

describe("reading", () => {
  test("says what the browser says", async () => {
    const { host, prompts } = createFakeBrowser({
      permissions: { camera: "granted", microphone: "denied" },
    });

    const { camera, microphone, location } = await open(host);

    expect(camera.get()).toEqual({ status: "granted" });
    expect(microphone.get()).toEqual({
      status: "blocked",
      settings: { kind: "explain" },
    });
    expect(location.get().status).toBe("askable");
    expect(prompts).toEqual([]);
  });

  test("a website has no way to the photos", async () => {
    const { iris } = await open(createFakeBrowser().host);

    expect(iris.permission("photos").get()).toEqual({ status: "unavailable" });
  });

  test("a browser that knows nothing about permissions can still be asked", async () => {
    const { host, navigator } = createFakeBrowser({ admits: "nothing" });
    const { permissions: _, ...older } = navigator;

    for (const one of [host, { ...host, navigator: older }]) {
      const { camera } = await open(one);

      expect(camera.get().status).toBe("askable");
      expect(await tap(camera)).toEqual({ status: "granted" });
    }
  });

  test("without https there is nothing to open", async () => {
    const { host } = createFakeBrowser();

    const { camera, location } = await open({
      ...host,
      navigator: {},
    });

    expect(camera.get()).toEqual({ status: "unavailable" });
    expect(location.get()).toEqual({ status: "unavailable" });
  });

  test("without a page, the error says where that happens", async () => {
    const { camera } = await open({ navigator: {} });

    await expect(camera.ensure()).rejects.toMatchObject({
      code: "NO_ANSWER",
      cause: new Error(
        "browser() reads a page, and there is none. That is so on a server, and in a test without a DOM.",
      ),
    });
  });

  test("a server says nothing at all", async () => {
    const { navigator } = createFakeBrowser();
    const { iris, camera } = await open({ navigator });

    expect(camera.get()).toEqual({ status: "unknown" });
    expect(iris.permission("photos").get()).toEqual({ status: "unknown" });

    iris.dispose();
  });
});

describe("a device that is not there", () => {
  test("is known before anybody asks", async () => {
    const { host, prompts } = createFakeBrowser({ devices: ["audioinput"] });
    const { camera, microphone, call } = await open(host);

    expect(camera.get()).toEqual({ status: "unavailable" });
    expect(microphone.get().status).toBe("askable");
    expect(call.get()).toEqual({ status: "unavailable", by: ["camera"] });
    expect(prompts).toEqual([]);
  });

  test("comes back when it is plugged in", async () => {
    const { host, plug } = createFakeBrowser({ devices: ["audioinput"] });
    const { camera } = await open(host);

    plug(["audioinput", "videoinput"]);
    await settle();

    expect(camera.get().status).toBe("askable");
  });

  test.each([
    { when: "the page is in the background", isVisible: false, hasFocus: true },
    { when: "another window is in front", isVisible: true, hasFocus: false },
  ])(
    "is not looked for while $when, because a browser would wait with its answer",
    async ({ isVisible, hasFocus }) => {
      const { host, fake, navigator } = createFakeBrowser();

      Object.assign(fake, { isVisible, hasFocus });

      const { mediaDevices } = navigator;

      if (mediaDevices === undefined) {
        throw new Error("This fake has devices.");
      }

      mediaDevices.enumerateDevices = () => new Promise(() => {});

      const { camera } = await open(host);

      expect(camera.get().status).toBe("askable");
    },
  );

  test("a browser that names no device may only be hiding them", async () => {
    const { host, fake } = createFakeBrowser();

    fake.devices = [];

    const { camera } = await open(host);

    expect(camera.get().status).toBe("askable");
  });

  test("was looked for and not found, and stays that way on return", async () => {
    const { host, fake, comeBack } = createFakeBrowser();

    fake.devices = [];

    const { camera } = await open(host);

    expect(await tap(camera)).toEqual({ status: "unavailable" });

    comeBack();
    await settle();

    expect(camera.get()).toEqual({ status: "unavailable" });

    fake.devices = ["videoinput"];
    comeBack();
    await settle();

    expect(camera.get().status).toBe("askable");
  });

  test("is not offered for a moment to somebody who comes back", async () => {
    const { host, fake, listeners } = createFakeBrowser({
      devices: ["audioinput"],
    });

    const { camera, call } = await open(host);

    fake.hasFocus = false;
    listeners.tell("visibilitychange");
    await settle();

    expect(camera.get()).toEqual({ status: "unavailable" });
    expect(call.get()).toEqual({ status: "unavailable", by: ["camera"] });
  });

  test("is noticed on return when it was unplugged in the meantime", async () => {
    const { host, fake, listeners, comeBack } = createFakeBrowser({
      permissions: { camera: "granted" },
    });

    const { camera } = await open(host);

    fake.devices = ["audioinput"];
    comeBack();
    await settle();

    expect(camera.get()).toEqual({ status: "unavailable" });

    fake.devices = ["audioinput", "videoinput"];
    comeBack();
    await settle();

    expect(camera.get()).toEqual({ status: "granted" });

    fake.hasFocus = false;
    listeners.tell("visibilitychange");
    await settle();

    expect(camera.get()).toEqual({ status: "granted" });
  });

  test("can be there after something was plugged in, also when the browser hides it", async () => {
    const { host, fake, plug } = createFakeBrowser();

    fake.devices = [];

    const { camera } = await open(host);

    await tap(camera);
    plug([]);
    await settle();

    expect(camera.get().status).toBe("askable");
  });

  test("without a microphone, asking for both names the microphone", async () => {
    const { host, fake, prompts } = createFakeBrowser();
    const { camera, microphone, call } = await open(host);

    fake.devices = ["videoinput"];

    expect(await tap(call)).toMatchObject({
      status: "unavailable",
      by: ["microphone"],
    });
    expect(camera.get().status).toBe("granted");
    expect(microphone.get().status).toBe("unavailable");
    expect(prompts).toEqual([["camera"]]);
  });

  test("without a camera, asking for both names the camera and asks for nothing", async () => {
    const { host, fake, prompts } = createFakeBrowser();
    const { camera, microphone, call } = await open(host);

    fake.devices = ["audioinput"];

    expect(await tap(call)).toEqual({ status: "unavailable", by: ["camera"] });
    expect(camera.get().status).toBe("unavailable");
    expect(microphone.get().status).toBe("askable");
    expect(prompts).toEqual([]);
  });
});

describe("asking for the camera", () => {
  test("opens it, and turns its light off again", async () => {
    const { host, tracks } = createFakeBrowser();
    const { camera } = await open(host);

    expect(await tap(camera)).toEqual({ status: "granted" });
    expect(tracks).toEqual([{ isStopped: true }]);
  });

  test("a no is a block", async () => {
    const { host } = createFakeBrowser({ reply: "block" });
    const { camera } = await open(host);

    expect((await tap(camera)).status).toBe("blocked");
  });

  test("a prompt that was closed can be shown again", async () => {
    const { host } = createFakeBrowser({ reply: "dismiss" });
    const { camera } = await open(host);

    expect((await tap(camera)).status).toBe("askable");
  });

  test("Safari admits a block once it is asked", async () => {
    const { host, prompts } = createFakeBrowser({
      admits: "no block",
      permissions: { camera: "denied" },
    });

    const { camera } = await open(host);

    expect(camera.get().status).toBe("askable");
    expect((await tap(camera)).status).toBe("blocked");
    expect(prompts).toEqual([]);
  });

  test("the system can refuse what the browser allows", async () => {
    const { host, fake } = createFakeBrowser();
    const { camera } = await open(host);

    fake.trouble = "NotAllowedError";

    expect((await tap(camera)).status).toBe("blocked");
  });

  test.each(["NotReadableError", "AbortError"])(
    "a camera that another app uses is allowed all the same: %s",
    async (trouble) => {
      const { host, fake } = createFakeBrowser({ admits: "nothing" });
      const { camera } = await open(host);

      fake.trouble = trouble;

      expect(await tap(camera)).toEqual({ status: "granted" });
    },
  );

  test("anything else is the caller's to know, and a yes before it still counts", async () => {
    const { host, fake } = createFakeBrowser();
    const { camera } = await open(host);

    fake.trouble = "SecurityError";

    await expect(tap(camera)).rejects.toThrow("SecurityError");
    expect(camera.get()).toEqual({ status: "granted" });
  });
});

describe("a yes that the browser does not admit", () => {
  test("lasts until the page is loaded again", async () => {
    const { host, comeBack, prompts } = createFakeBrowser({
      admits: "nothing",
    });

    const { camera, microphone, location, call } = await open(host);

    await tap(call);
    await tap(location);
    comeBack();
    await settle();

    for (const handle of [camera, microphone, location]) {
      expect(handle.get()).toEqual({ status: "granted" });
    }

    expect(prompts).toHaveLength(2);
    expect((await open(host)).camera.get().status).toBe("askable");
  });

  test("of the camera alone lasts too", async () => {
    const { host, comeBack } = createFakeBrowser({ admits: "nothing" });
    const { camera, microphone } = await open(host);

    await tap(camera);
    comeBack();
    await settle();

    expect(camera.get()).toEqual({ status: "granted" });
    expect(microphone.get().status).toBe("askable");
  });

  test("is over when the browser admitted it and then took it back", async () => {
    const { host, change } = createFakeBrowser();
    const { camera } = await open(host);

    await tap(camera);
    change("camera", "prompt");
    await settle();

    expect(camera.get().status).toBe("askable");
  });

  test("is over as well when the browser admitted it only later", async () => {
    const { host, navigator, comeBack } = createFakeBrowser();
    const said: { state: "granted" | "prompt" } = { state: "prompt" };

    navigator.permissions = {
      query: async () => ({
        ...said,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
    };

    const { camera } = await open(host);

    await tap(camera);

    said.state = "granted";
    comeBack();
    await settle();

    said.state = "prompt";
    comeBack();
    await settle();

    expect(camera.get().status).toBe("askable");
  });
});

describe("asking for the camera and the microphone", () => {
  test("is one prompt, and both lights go off", async () => {
    const { host, prompts, tracks } = createFakeBrowser();
    const { call } = await open(host);

    expect(await tap(call)).toEqual({ status: "granted" });
    expect(prompts).toEqual([["camera", "microphone"]]);
    expect(tracks).toEqual([{ isStopped: true }, { isStopped: true }]);
  });

  test("with the location it is two prompts, and not three", async () => {
    const { host, prompts } = createFakeBrowser();
    const { iris } = await open(host);

    expect(await tap(iris.group("camera", "microphone", "location"))).toEqual({
      status: "granted",
    });
    expect(prompts).toEqual([["camera", "microphone"], ["geolocation"]]);
  });

  test("the camera and the location say nothing about the microphone", async () => {
    const { host, prompts } = createFakeBrowser();
    const { iris } = await open(host);

    await tap(iris.group("camera", "location"));

    expect(prompts).toEqual([["camera"], ["geolocation"]]);
  });

  test("a no is a no to both", async () => {
    const { host } = createFakeBrowser({ reply: "block" });
    const { call } = await open(host);

    expect(await tap(call)).toMatchObject({
      status: "blocked",
      by: ["camera", "microphone"],
    });
  });

  test("Firefox refuses before it writes the block down", async () => {
    const { host, prompts } = createFakeBrowser({
      reply: "block",
      isLate: true,
    });

    const { call, camera, microphone } = await open(host);

    expect(await tap(call)).toMatchObject({
      status: "blocked",
      by: ["camera", "microphone"],
    });
    expect(camera.get().status).toBe("blocked");
    expect(microphone.get().status).toBe("blocked");
    expect(prompts).toEqual([["camera", "microphone"]]);
  });

  test("a no because of one of them blocks only that one", async () => {
    const { host } = createFakeBrowser({
      admits: "no block",
      permissions: { camera: "granted", microphone: "denied" },
    });

    const adapter = browser(host);
    const shared = adapter.together?.(["camera", "microphone"]);

    expect(await shared?.ask()).toEqual({
      camera: { status: "granted" },
      microphone: { status: "blocked" },
    });
  });

  test("the system can refuse both", async () => {
    const { host, fake } = createFakeBrowser();
    const { call } = await open(host);

    fake.trouble = "NotAllowedError";

    expect(await tap(call)).toMatchObject({
      status: "blocked",
      by: ["camera", "microphone"],
    });
  });
});

describe("asking for the location", () => {
  test("a place is a yes", async () => {
    const { host, prompts } = createFakeBrowser();
    const { location } = await open(host);

    expect(await tap(location)).toEqual({ status: "granted" });
    expect(prompts).toEqual([["geolocation"]]);
  });

  test("a no is a block, and a closed prompt is not", async () => {
    const blocked = await open(createFakeBrowser({ reply: "block" }).host);
    const closed = await open(createFakeBrowser({ reply: "dismiss" }).host);

    expect((await tap(blocked.location)).status).toBe("blocked");
    expect((await tap(closed.location)).status).toBe("askable");
  });

  test("a place that is not found was still allowed", async () => {
    const { host, fake } = createFakeBrowser({ admits: "nothing" });
    const { location } = await open(host);

    fake.positionCode = 2;

    expect(await tap(location)).toEqual({ status: "granted" });
  });

  test("a place that takes too long is read again", async () => {
    const { host, fake, positions } = createFakeBrowser();
    const { location } = await open(host);

    fake.positionCode = 3;

    expect(await tap(location)).toEqual({ status: "granted" });
    expect(positions).toHaveLength(1);

    const older = createFakeBrowser({ admits: "nothing" });
    const { location: unsure } = await open(older.host);

    older.fake.positionCode = 3;

    expect((await tap(unsure)).status).toBe("askable");
  });

  test("somebody who thinks for longer than that is still heard", async () => {
    const { host, fake, positions, prompts } = createFakeBrowser();
    const { location } = await open(host);

    fake.thinks = 3;

    expect(await tap(location)).toEqual({ status: "granted" });
    expect(positions).toHaveLength(4);
    expect(prompts).toEqual([["geolocation"]]);
  });

  test("a prompt that nobody answers ends after a minute", async () => {
    const { host, fake, positions } = createFakeBrowser();
    const { location } = await open(host);

    fake.thinks = Infinity;

    expect((await tap(location)).status).toBe("askable");

    const waited = positions.reduce((sum, { timeout = 0 }) => sum + timeout, 0);

    expect(waited).toBe(60_000);
  });

  test("it waits for a while and takes an old place, but never gives up at once", async () => {
    const { host, positions } = createFakeBrowser();
    const { location } = await open(host);

    await tap(location);

    const [options] = positions;

    expect(options?.timeout).toBeGreaterThan(1000);
    expect(options?.maximumAge).toBe(Infinity);
  });
});

describe("a page that may not have it, whoever allows it", () => {
  test("without https there is no location, and nobody is asked", async () => {
    const { host, prompts } = createFakeBrowser();

    const { location } = await open({
      ...host,
      isSecureContext: false,
    });

    expect(location.get()).toEqual({ status: "unavailable" });
    expect(await location.ensure()).toEqual({ status: "unavailable" });
    expect(prompts).toEqual([]);
  });

  test("a frame or a server can forbid each of them", async () => {
    const { host, fake, prompts } = createFakeBrowser();

    fake.forbidden = ["camera", "geolocation"];

    const { camera, iris, location, microphone } = await open(host);

    expect(camera.get()).toEqual({ status: "unavailable" });
    expect(location.get()).toEqual({ status: "unavailable" });
    expect(microphone.get().status).toBe("askable");

    expect(await iris.group("camera", "microphone").ensure()).toEqual({
      status: "unavailable",
      by: ["camera"],
    });

    expect(prompts).toEqual([]);
  });

  test("a browser that does not say so can still be asked", async () => {
    const { host } = createFakeBrowser();
    const { document, navigator } = host;

    if (document === undefined) {
      throw new Error("There is no page.");
    }

    delete document.featurePolicy;

    const { location } = await open({ document, navigator });

    expect(location.get().status).toBe("askable");
  });
});

test("a prompt that is ignored does not hold back the others", async () => {
  const { host, prompts } = createFakeBrowser({ reply: "ignore" });
  const { camera, location } = await open(host);

  tap(location).catch(reportError);
  await settle();
  tap(camera).catch(reportError);
  await settle();

  expect(prompts).toEqual([["geolocation"], ["camera"]]);
});

describe("watching", () => {
  test("a change next to the address is heard at once", async () => {
    const { host, change } = createFakeBrowser({
      permissions: { camera: "denied" },
    });

    const { camera } = await open(host);

    change("camera", "prompt");
    await settle();

    expect(camera.get().status).toBe("askable");

    change("camera", "granted");
    await settle();

    expect(camera.get().status).toBe("granted");
  });

  test("only a change next to the address can end a block, and a new device cannot", () => {
    const { host, listeners } = createFakeBrowser();
    const reasons: string[] = [];

    const stop = browser(host).watch((reason) => {
      reasons.push(reason);
    });

    listeners.tell("devicechange");

    expect(reasons).toEqual(["returned"]);

    stop();
  });

  test("leaving the page is no reason to look", async () => {
    const { host, fake, listeners } = createFakeBrowser();
    let looks = 0;

    const stop = browser(host).watch(() => {
      looks += 1;
    });

    fake.isVisible = false;
    listeners.tell("visibilitychange");

    expect(looks).toBe(0);

    fake.isVisible = true;
    listeners.tell("visibilitychange");

    expect(looks).toBe(1);

    stop();
  });
});

test("native is the navigator that was passed in", async () => {
  const { host, navigator } = createFakeBrowser();
  const { iris } = await open(host);

  expect(iris.native).toBe(navigator);
});
