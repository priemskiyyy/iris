import { expect, test } from "src/page.fixture";

test.beforeEach(async ({ change }) => {
  await change({
    camera: "prompt",
    microphone: "prompt",
    geolocation: "prompt",
  });
});

test.afterEach(({ problems }) => {
  expect(problems).toEqual([]);
});

test("the server knows nothing about the device", async ({ request }) => {
  const page = await (await request.get("/")).text();

  for (const name of ["call", "location", "photos", "fresh"]) {
    expect(page).toContain(`<output aria-label="${name}">unknown</output>`);
  }

  expect(page).toContain('<output aria-label="status">idle</output>');
});

test("the page wakes up without a mismatch, although Iris was started before", async ({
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
});

test("starting opens nothing", async ({ visit }) => {
  const page = await visit();

  expect(await page.evaluate(() => window.seen.opened)).toBe(0);
});

test("the open page hears of a change at once, and only what changed renders", async ({
  change,
  visit,
}) => {
  const page = await visit();
  const before = await page.evaluate(() => ({ ...window.seen.renders }));

  await change({ camera: "denied" });

  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "blocked camera",
  );
  await expect(page.getByRole("status", { name: "fresh" })).toHaveText(
    "blocked",
  );
  await expect(page.getByRole("status", { name: "selected" })).toHaveText(
    "false",
  );
  await expect(page.getByRole("status", { name: "equal" })).toHaveText("false");
  expect(await page.evaluate(() => window.seen.renders)).toEqual(before);

  await change({ camera: "prompt" });

  await expect(
    page.getByRole("button", { name: "allow camera and microphone" }),
  ).toBeVisible();

  await change({ camera: "granted" });

  await expect(
    page.getByRole("button", { name: "allow microphone" }),
  ).toBeVisible();
  await expect(page.getByRole("status", { name: "selected" })).toHaveText(
    "true",
  );
});

test("ensure on a real block opens nothing", async ({ change, visit }) => {
  await change({ camera: "denied" });

  const page = await visit();

  const status = await page.evaluate(async () => {
    const camera = await window.iris.permission("camera").ensure();

    return camera.status;
  });

  expect(status).toBe("blocked");
  expect(await page.evaluate(() => window.seen.opened)).toBe(0);
});

test("ensure when everything is granted opens nothing", async ({
  change,
  visit,
}) => {
  await change({
    camera: "granted",
    microphone: "granted",
    geolocation: "granted",
  });

  const page = await visit();

  await expect(page.getByRole("status", { name: "call" })).toHaveText("join");

  const answer = await page.evaluate(async () => {
    const all = await window.iris
      .group("camera", "microphone", "location")
      .ensure();

    return all.status;
  });

  expect(answer).toBe("granted");
  expect(await page.evaluate(() => window.seen.opened)).toBe(0);
});

test("a screen that comes back shows what is so now", async ({
  change,
  visit,
}) => {
  const page = await visit();

  await page.getByRole("button", { name: "toggle" }).click();
  await expect(
    page.getByRole("button", { name: "allow camera and microphone" }),
  ).toHaveCount(0);
  await change({ camera: "denied" });
  await page.getByRole("button", { name: "toggle" }).click();

  await expect(page.getByRole("status", { name: "call" })).toHaveText(
    "blocked camera",
  );
});

// Chrome without a window refuses a place at once and leaves the permission open, like somebody who closes the prompt.
test("a prompt that was closed can be shown again", async ({ visit }) => {
  const page = await visit();

  await page.getByRole("button", { name: "allow location" }).click();
  await page.waitForFunction(() => window.seen.located === 1);

  await expect(
    page.getByRole("button", { name: "allow location" }),
  ).toBeVisible();
});

test("a place that is allowed is found", async ({ change, context, visit }) => {
  await context.setGeolocation({ latitude: 52.5, longitude: 13.4 });
  await change({ geolocation: "granted" });

  const page = await visit();

  expect(
    await page.evaluate(() => window.adapter.sources.location.ask()),
  ).toEqual({ status: "granted" });
});
