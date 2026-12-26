import { expect, test } from "src/page.fixture";

test("the page wakes up without a mismatch, and opens nothing", async ({
  problems,
  visit,
}) => {
  const page = await visit();

  expect(await page.evaluate(() => window.seen.mismatches)).toEqual([]);
  await expect(
    page.getByRole("button", { name: "allow camera and microphone" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "allow location" }),
  ).toBeVisible();
  await expect(page.getByRole("status", { name: "photos" })).toHaveText(
    "unavailable",
  );
  expect(await page.evaluate(() => window.seen.opened)).toBe(0);
  expect(problems).toEqual([]);
});
