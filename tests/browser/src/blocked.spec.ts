import { expect, test } from "src/page.fixture";

test("a block is known at once, and ensure opens nothing", async ({
  problems,
  visit,
}) => {
  const page = await visit();

  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "blocked camera and microphone",
  );
  await expect(page.getByRole("status", { name: "location" })).toHaveText(
    "blocked",
  );

  const status = await page.evaluate(async () => {
    const all = await window.iris
      .group("camera", "microphone", "location")
      .ensure();

    return all.status;
  });

  expect(status).toBe("blocked");
  expect(await page.evaluate(() => window.seen)).toMatchObject({
    opened: 0,
    located: 0,
  });
  expect(problems).toEqual([]);
});
