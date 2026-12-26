import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import { custom } from "src/utils/custom";
import { Iris } from "src/utils/Iris";
import { openCamera, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

const camera = permission({ reason: "Scan tickets" });

describe("an adapter that breaks its promise", () => {
  // What a JavaScript SDK can say one day, whatever the types promise.
  const answerWithUnknown = async () => {
    const answer: Answer<"camera"> = { status: "granted" };

    Object.assign(answer, { status: "denied" });

    return answer;
  };

  test("reading a word that nobody knows is like reading nothing", async () => {
    const iris = openCamera({ read: answerWithUnknown });

    await iris.start();

    expect(iris.status.get()).toEqual({ state: "ready" });
    expect(iris.permission("camera").get().status).toBe("unknown");
  });

  test("a prompt that answers with one goes back to where it was", async () => {
    const iris = openCamera({ ask: answerWithUnknown });

    await iris.start();

    await expect(tap(iris.permission("camera"))).rejects.toThrow("denied");
    expect(iris.permission("camera").get().status).toBe("askable");
  });

  test("ensure does not answer with what was so before", async () => {
    let isGone = false;

    const iris = openCamera({
      read: async () => {
        if (isGone) {
          throw new Error("module gone");
        }

        return { status: "granted" };
      },
    });

    await iris.start();
    isGone = true;

    await expect(iris.permission("camera").ensure()).rejects.toThrow(
      "The platform did not say whether camera is allowed.",
    );
  });

  test("ensure asks for nothing while it is silent about one of them", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { camera: "granted", microphone: "askable" },
    });

    let isGone = false;

    const iris = new Iris({
      permissions: { camera, microphone: permission({ reason: "Talk" }) },
      adapter: {
        ...adapter,
        sources: {
          ...adapter.sources,
          camera: {
            ...adapter.sources.camera,
            read: async () => {
              if (isGone) {
                throw new Error("module gone");
              }

              return { status: "granted" };
            },
          },
        },
      },
    });

    await iris.start();
    isGone = true;

    await expect(iris.group("camera", "microphone").ensure()).rejects.toThrow(
      "The platform did not say",
    );
    expect(prompts.shown).toEqual([]);
  });

  test("a no still holds while it is silent", async () => {
    let isGone = false;

    const iris = openCamera({
      read: async () => {
        if (isGone) {
          throw new Error("module gone");
        }

        return { status: "blocked" };
      },
    });

    await iris.start();
    isGone = true;

    expect((await iris.permission("camera").ensure()).status).toBe("blocked");
  });

  test("custom takes one that is a class", async () => {
    const { adapter } = createMockAdapter({
      permissions: { camera: "granted" },
    });

    class Mine implements Adapter<"camera"> {
      name = "mine";
      native = undefined;
      settings = adapter.settings;
      sources = adapter.sources;
      #isWatched = false;

      watch(look: Parameters<Adapter["watch"]>[0]) {
        this.#isWatched = true;

        return adapter.watch(look);
      }

      get isWatched() {
        return this.#isWatched;
      }
    }

    const mine = new Mine();

    const iris = new Iris({
      permissions: { camera, health: permission({ reason: "Count" }) },
      adapter: custom(mine, {
        health: {
          read: async () => ({ status: "granted" }),
          ask: async () => ({ status: "granted" }),
        },
      }),
    });

    await iris.start();

    expect(mine.isWatched).toBe(true);
    expect(iris.group("camera", "health").get()).toEqual({ status: "granted" });
  });
});
