import { expect, test } from "src/page.fixture";

test.afterEach(({ problems }) => {
  expect(problems).toEqual([]);
});

test("what the server forbids to the page is not there", async ({ visit }) => {
  const page = await visit("/forbidden");

  await expect(page.getByRole("status", { name: "location" })).toHaveText(
    "unavailable",
  );
  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "no camera",
  );
});
