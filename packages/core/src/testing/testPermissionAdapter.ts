import { adapterLaws } from "src/testing/adapterLaws";
import type { AdapterFixture } from "src/types/testing/AdapterFixture";
import { describe, expect, test } from "vitest";

/**
 * Tests that an adapter of your own keeps its promises: it reads without a
 * prompt, says what came of asking, and stops listening. It runs in Vitest,
 * over a fake SDK, so it says nothing about a real device.
 *
 * @example
 * ```ts
 * testPermissionAdapter("mine", () => {
 *   const sdk = createFakeSdk();
 *
 *   return {
 *     adapter: mine(sdk),
 *     prompts: () => sdk.prompts.length,
 *     listeners: () => sdk.listeners.size,
 *     comeBack: () => sdk.emit("active"),
 *   };
 * });
 * ```
 */
export const testPermissionAdapter = (
  name: string,
  create: () => AdapterFixture,
) => {
  describe(`${name} is an adapter`, () => {
    for (const [law, keep] of Object.entries(adapterLaws)) {
      test(law, async () => {
        expect.hasAssertions();
        await keep(create());
      });
    }
  });
};
