import { createMockAdapter } from "src/mock/createMockAdapter";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";
import { expect, test } from "vitest";

test("one permission, from the prompt to Settings and back", async () => {
  const permissions = { camera: permission({ reason: "Scan tickets" }) };

  const { adapter, prompts, settings, app } = createMockAdapter({
    platform: "ios",
    permissions: { camera: "askable" },
  });

  const iris = new Iris({ permissions, adapter });

  await iris.start();

  const answer = iris.permission("camera").ensure();

  await prompts.answer("allow");

  expect((await answer).status).toBe("granted");

  await settings.change({ camera: "blocked" });

  expect(iris.permission("camera").get().status).toBe("blocked");

  await app.resume();

  expect(prompts.shown).toEqual(["camera"]);
});
