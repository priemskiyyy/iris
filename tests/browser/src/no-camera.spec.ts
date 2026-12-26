import { expect, test } from "src/page.fixture";

test("the page knows that there is no camera before anybody is asked", async ({
  visit,
}) => {
  const page = await visit();

  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "no camera",
  );

  const microphone = await page.evaluate(async () => {
    const answer = await window.iris.permission("microphone").ensure();

    return answer.status;
  });

  expect(microphone).toBe("granted");
  expect(await page.evaluate(() => window.seen.opened)).toBe(1);
});
