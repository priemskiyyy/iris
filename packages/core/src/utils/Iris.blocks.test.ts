import type { HeldRead } from "src/laws/HeldPhone.fixture";
import { HeldPhone } from "src/laws/HeldPhone.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import type { Source } from "src/types/Source";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import { openCamera, settle, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

const camera = permission({ reason: "Scan tickets" });
const microphone = permission({ reason: "Record the talk" });

/** The camera of react-native-permissions on Android: a read never admits a block, also after somebody asked. */
const openHidden = async (others: { microphone?: "unavailable" } = {}) => {
  const mock = createMockAdapter({
    platform: "android",
    permissions: { camera: "askable", microphone: "askable", ...others },
  });

  const { sources } = mock.adapter;

  const hidden: Source<"camera"> = {
    ask: sources.camera.ask,
    read: async () => {
      const answer = await sources.camera.read();

      if (answer.status === "blocked") {
        return { status: "askable", proof: "none" };
      }

      return answer;
    },
  };

  const iris = new Iris({
    permissions: { camera, microphone },
    adapter: { ...mock.adapter, sources: { ...sources, camera: hidden } },
  });

  await iris.start();

  const answer = tap(iris.permission("camera"));

  await mock.prompts.answer("refuse for good");
  await answer;

  return {
    ...mock,
    iris,
    camera: iris.permission("camera"),
    microphone: iris.permission("microphone"),
  };
};

describe("a proven block", () => {
  test("stays when a group cannot be granted anyway, and nobody is asked", async () => {
    const { camera, iris, prompts } = await openHidden({
      microphone: "unavailable",
    });

    const heard: string[] = [];

    camera.subscribe(() => heard.push(camera.get().status));

    expect(await iris.group("camera", "microphone").ensure()).toEqual({
      status: "unavailable",
      by: ["microphone"],
    });

    expect(camera.get().status).toBe("blocked");
    expect(heard).toEqual([]);
    expect(prompts.shown).toEqual(["camera"]);
  });

  test("is tried before the others, so nobody is asked for them in vain", async () => {
    const { camera, iris, prompts } = await openHidden();

    expect(await iris.group("microphone", "camera").ensure()).toMatchObject({
      status: "blocked",
      by: ["camera"],
    });

    expect(camera.get().status).toBe("blocked");
    expect(prompts.shown).toEqual(["camera"]);
  });

  test("that is gone is asked for first, and then the others", async () => {
    const { iris, prompts, settings } = await openHidden();

    await settings.change({ camera: "askable" });

    const answer = iris.group("microphone", "camera").ensure();

    await prompts.answer("allow");
    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["camera", "camera", "microphone"]);
  });

  test("is tried again by ensure, because the platform may only hide that it is gone", async () => {
    const { camera, prompts, settings } = await openHidden();

    await settings.change({ camera: "askable" });

    expect(camera.get().status).toBe("blocked");

    const answer = camera.ensure();

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
  });

  test("that the platform only remembers is shown, and tried again by ensure", async () => {
    const answers: Answer<"camera">[] = [
      { status: "blocked" },
      { status: "granted" },
    ];

    const iris = openCamera({
      read: async () => ({ status: "blocked", proof: "none" }),
      ask: async () => answers.shift() ?? { status: "unavailable" },
    });

    await iris.start();

    const camera = iris.permission("camera");

    expect(camera.get().status).toBe("blocked");
    expect((await camera.ensure()).status).toBe("blocked");
    expect(await camera.ensure()).toEqual({ status: "granted" });
  });

  test("that the platform is sure of is never tried again", async () => {
    let asked = 0;

    const iris = openCamera({
      read: async () => ({ status: "blocked" }),
      ask: async () => {
        asked += 1;

        return { status: "blocked" };
      },
    });

    await iris.start();
    await iris.permission("camera").ensure();

    expect(asked).toBe(0);
  });

  test("an old button does not try it again, only ensure does", async () => {
    let asked = 0;

    const iris = openCamera({
      read: async () => ({ status: "askable", proof: "none" }),
      ask: async () => {
        asked += 1;

        return { status: "blocked" };
      },
    });

    await iris.start();

    const handle = iris.permission("camera");
    const old = handle.get();

    if (old.status !== "askable") {
      throw new Error("There is no button to tap.");
    }

    await old.ask();
    await iris.refresh();
    await old.ask();

    expect(asked).toBe(1);

    await handle.ensure();

    expect(asked).toBe(2);
  });

  test("stays when the prompt breaks", async () => {
    let isBroken = false;

    const iris = openCamera({
      read: async () => ({ status: "askable", proof: "none" }),
      ask: async () => {
        if (isBroken) {
          throw new Error("no activity");
        }

        return { status: "blocked" };
      },
    });

    await iris.start();
    await tap(iris.permission("camera"));
    isBroken = true;

    await expect(iris.permission("camera").ensure()).rejects.toThrow(
      "no activity",
    );

    expect(iris.permission("camera").get().status).toBe("blocked");
  });

  const openWatched = async () => {
    const { adapter } = createMockAdapter({
      permissions: { camera: "askable" },
    });

    const phone: {
      truth: Answer<"camera">;
      look: Parameters<Adapter["watch"]>[0];
    } = { truth: { status: "blocked" }, look: () => {} };

    const iris = new Iris({
      permissions: { camera },
      adapter: {
        ...adapter,
        sources: {
          camera: { ...adapter.sources.camera, read: async () => phone.truth },
        },
        watch: (look) => {
          phone.look = look;

          return () => {};
        },
      },
    });

    await iris.start();

    return { camera: iris.permission("camera"), phone };
  };

  test("ends with a change, also when the person comes back before it is read", async () => {
    const { camera: handle, phone } = await openWatched();

    phone.truth = { status: "askable", proof: "none" };
    phone.look("changed");
    phone.look("returned");
    await settle();

    expect(handle.get().status).toBe("askable");
  });

  test("a change that was heard already does not end it later", async () => {
    const { camera: handle, phone } = await openWatched();

    phone.look("changed");
    await settle();
    phone.truth = { status: "askable", proof: "none" };
    phone.look("returned");
    await settle();

    expect(handle.get().status).toBe("blocked");
  });

  test("ensure answers when somebody else opens a prompt in the same moment", async () => {
    const phone = new HeldPhone(["camera"], "never admits a block");

    const iris = new Iris({
      permissions: { camera },
      adapter: {
        name: "held",
        native: undefined,
        settings: { kind: "explain" },
        watch: phone.watch,
        sources: { camera: phone.createSource("camera") },
      },
    });

    const handle = iris.permission("camera");

    const answer = async (read: HeldRead | undefined) => {
      read?.answer();
      await settle();
    };

    const start = iris.start();
    const first = handle.ensure();

    // A newer read brings the button, and the answer to it is a no.
    phone.look("returned");
    await answer(phone.reads.pop());
    tap(handle).catch(reportError);
    await settle();
    phone.prompt?.answer("blocked");
    await settle();

    const second = handle.ensure();

    while (phone.reads.length > 0) {
      await answer(phone.reads.shift());
    }

    await start;
    expect((await first).status).toBe("blocked");
    expect((await second).status).toBe("blocked");
  });
});
