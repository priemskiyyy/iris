import { expect, test as base } from "@playwright/test";
import type { Page } from "@playwright/test";

type Name = "camera" | "microphone" | "geolocation";

type Setting = "granted" | "denied" | "prompt";

type Fixtures = {
  /** What the browser logged. Every test ends with none of it. */
  problems: string[];
  /** Changes a permission as somebody does next to the address. The page may be open. */
  change: (settings: Partial<Record<Name, Setting>>) => Promise<void>;
  /** Opens the page and waits until it is awake. */
  visit: (path?: "/" | "/forbidden") => Promise<Page>;
};

const NAMES: Name[] = ["camera", "microphone", "geolocation"];

export const test = base.extend<Fixtures>({
  problems: async ({ page }, use) => {
    const problems: string[] = [];

    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) {
        problems.push(message.text());
      }
    });
    page.on("pageerror", (error) => problems.push(error.message));

    await use(problems);
  },
  change: async ({ baseURL, browser, page }, use) => {
    const session = await page.context().newCDPSession(page);
    const { targetInfo } = await session.send("Target.getTargetInfo");
    const chrome = await browser.newBrowserCDPSession();

    await use(async (settings) => {
      for (const name of NAMES) {
        const setting = settings[name];

        if (setting === undefined) {
          continue;
        }

        await chrome.send("Browser.setPermission", {
          permission: { name },
          setting,
          ...(baseURL === undefined ? {} : { origin: baseURL }),
          ...(targetInfo.browserContextId === undefined
            ? {}
            : { browserContextId: targetInfo.browserContextId }),
        });
      }
    });
  },
  visit: async ({ page, problems }, use) => {
    await use(async (path = "/") => {
      problems.length = 0;
      await page.goto(path);
      await expect(page.getByRole("status", { name: "status" })).toHaveText(
        "ready",
      );

      return page;
    });
  },
});

export { expect };
