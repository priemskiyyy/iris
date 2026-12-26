import { expect, test } from "src/page.fixture";

test("a page without https has none of them", async ({ visit }) => {
  const page = await visit();

  expect(await page.evaluate(() => window.isSecureContext)).toBe(false);
  await expect(page.getByRole("status", { name: "location" })).toHaveText(
    "unavailable",
  );
  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "no camera and microphone",
  );
});
