import { expect, test } from "src/page.fixture";

test.afterEach(({ problems }) => {
  expect(problems).toEqual([]);
});

// WebKit still says "prompt" of a camera that it has just refused.
test("a camera that was refused can be asked for again", async ({ visit }) => {
  const page = await visit();

  const button = page.getByRole("button", {
    name: "allow camera and microphone",
  });

  await button.click();
  await page.waitForFunction(() => window.seen.opened === 1);
  await expect(button).toBeVisible();

  await button.click();
  await page.waitForFunction(() => window.seen.opened === 2);
  await expect(button).toBeVisible();
});

test("a location that was refused is blocked", async ({ visit }) => {
  const page = await visit();

  await page.getByRole("button", { name: "allow location" }).click();

  await expect(page.getByRole("status", { name: "location" })).toHaveText(
    "blocked",
  );
});
