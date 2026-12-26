import type { Answer } from "src/types/Answer";
import { openCamera, settle } from "src/utils/Iris.fixture";
import { describe, expect, test } from "vitest";

describe("an Iris that is disposed", () => {
  test("hears no answer that was under way", async () => {
    let answerRead: (answer: Answer<"camera">) => void = () => {};

    const iris = openCamera({
      read: () =>
        new Promise((resolve) => {
          answerRead = resolve;
        }),
    });

    const start = iris.start();

    await settle();
    iris.dispose();
    answerRead({ status: "granted" });
    await start;

    expect(iris.permission("camera").get().status).toBe("unknown");
  });

  test("reads nothing when that happens while it starts", async () => {
    let reads = 0;

    const iris = openCamera({
      read: async () => {
        reads += 1;

        return { status: "granted" };
      },
    });

    iris.status.subscribe(() => {
      if (iris.status.get().state === "loading") {
        iris.dispose();
      }
    });

    await iris.start();

    expect(reads).toBe(0);
    expect(iris.status.get()).toEqual({ state: "disposed" });
  });
});
