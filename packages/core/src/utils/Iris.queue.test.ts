import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import { settle, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { expect, test } from "vitest";

const visit = {
  camera: permission({ reason: "Scan" }),
  location: permission({ reason: "Map" }),
};

/** The prompt for the camera is one that nobody ever answers. */
const openIgnored = async (
  queue?: Adapter["queue"],
): Promise<{ iris: Iris<typeof visit>; opened: string[] }> => {
  const { adapter } = createMockAdapter({
    platform: "chrome",
    permissions: { camera: "askable", location: "askable" },
  });

  const opened: string[] = [];

  const camera = {
    ...adapter.sources.camera,
    ask: () => {
      opened.push("camera");

      return new Promise<Answer<"camera">>(() => {});
    },
  };

  const location = {
    ...adapter.sources.location,
    ask: async (): Promise<Answer<"location">> => {
      opened.push("location");

      return { status: "granted" };
    },
  };

  const iris = new Iris({
    permissions: visit,
    adapter: {
      ...adapter,
      sources: { camera, location },
      ...(queue === undefined ? {} : { queue }),
    },
  });

  await iris.start();

  return { iris, opened };
};

test("on a phone the second prompt waits, because two at once lose one of them", async () => {
  const { iris, opened } = await openIgnored();

  tap(iris.permission("camera")).catch(reportError);
  tap(iris.permission("location")).catch(reportError);
  await settle();

  expect(opened).toEqual(["camera"]);
  expect(iris.permission("location").get().status).toBe("asking");
});

test("where the platform has its own queue, one ignored prompt does not hold back the others", async () => {
  const { iris, opened } = await openIgnored("platform");

  tap(iris.permission("camera")).catch(reportError);

  expect(await tap(iris.permission("location"))).toEqual({ status: "granted" });
  expect(opened).toEqual(["camera", "location"]);
  expect(iris.permission("camera").get().status).toBe("asking");
});
