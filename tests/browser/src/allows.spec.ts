import { expect, test } from "src/page.fixture";

test("one tap is one request, both are granted, and both lights go off", async ({
  problems,
  visit,
}) => {
  const page = await visit();

  await expect(
    page.getByRole("button", { name: "allow camera and microphone" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "allow camera and microphone" })
    .click();
  await expect(page.getByRole("status", { name: "call" })).toHaveText("join");

  expect(await page.evaluate(() => window.seen.opened)).toBe(1);
  expect(
    await page.evaluate(() =>
      window.seen.tracks
        .map(({ kind, readyState }) => `${kind} ${readyState}`)
        .sort(),
    ),
  ).toEqual(["audio ended", "video ended"]);
  expect(problems).toEqual([]);
});
