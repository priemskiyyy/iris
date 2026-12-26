import { expect, test } from "src/page.fixture";

test("what was allowed before is granted, and ensure opens nothing", async ({
  problems,
  visit,
}) => {
  const page = await visit();

  await expect(page.getByRole("status", { name: "call" })).toHaveText("join");
  await expect(page.getByRole("status", { name: "location" })).toHaveText(
    "granted",
  );

  const status = await page.evaluate(async () => {
    const all = await window.iris
      .group("camera", "microphone", "location")
      .ensure();

    return all.status;
  });

  expect(status).toBe("granted");
  expect(await page.evaluate(() => window.seen.opened)).toBe(0);
  expect(problems).toEqual([]);
});
