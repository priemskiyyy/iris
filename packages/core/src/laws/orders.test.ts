import type { Honesty } from "src/laws/HeldPhone.fixture";
import { runEveryOrder } from "src/laws/orders.fixture";
import { expect, test } from "vitest";

// 4 for every run of the tests. CI goes to 6, and to 7 at night.
const depth = Number(process.env.IRIS_DEPTH ?? 4);

test.each<Honesty>([
  "honest",
  "hides a block",
  "never admits a block",
  "remembers a block",
])(
  "a phone that is %s: no order of events breaks a law",
  { timeout: 3_600_000 },
  async (honesty) => {
    const { count, broken } = await runEveryOrder(depth, honesty);

    console.info(`${honesty}: ${count} orders of up to ${depth} events`);
    expect(broken).toBeNull();
  },
);
