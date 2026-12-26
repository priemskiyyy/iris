import { defineConfig, devices } from "@playwright/test";

const isInCi = process.env.CI !== undefined;

// Only Chrome can be told what a person does while the page is open. Firefox is told before it starts.
const chrome = (...args: string[]) => ({
  ...devices["Desktop Chrome"],
  launchOptions: { args },
});

const FAKE_DEVICES = "--use-fake-device-for-media-stream";

const firefox = (preferences: Record<string, boolean | number | string>) => ({
  ...devices["Desktop Firefox"],
  launchOptions: {
    firefoxUserPrefs: {
      "media.navigator.streams.fake": true,
      ...preferences,
    },
  },
});

/** What Firefox calls a block for every page. */
const BLOCKED = 2;

export default defineConfig({
  testDir: "src",
  outputDir: "../../.artifacts/browser-results",
  forbidOnly: isInCi,
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4173", trace: "off" },
  projects: [
    {
      name: "Chrome, a person who changes permissions next to the address",
      testMatch: "changes.spec.ts",
      use: chrome(FAKE_DEVICES),
    },
    {
      name: "Chrome, a person who allows everything",
      testMatch: "allows.spec.ts",
      use: chrome(FAKE_DEVICES, "--use-fake-ui-for-media-stream"),
    },
    {
      name: "Chrome, a computer without a camera",
      testMatch: "no-camera.spec.ts",
      use: chrome(
        `${FAKE_DEVICES}=device-count=0`,
        "--use-fake-ui-for-media-stream",
      ),
    },
    {
      name: "Chrome, a page whose server forbids it",
      testMatch: "forbidden.spec.ts",
      use: chrome(FAKE_DEVICES),
    },
    {
      name: "Chrome, a page without https",
      testMatch: "insecure.spec.ts",
      // Chrome trusts 127.0.0.1 also without https, so this one needs a name.
      use: {
        ...chrome(
          FAKE_DEVICES,
          "--host-resolver-rules=MAP iris.test 127.0.0.1",
        ),
        baseURL: "http://iris.test:4173",
      },
    },
    {
      name: "Firefox, a person who was not asked yet",
      testMatch: "wakes.spec.ts",
      use: firefox({}),
    },
    {
      name: "Firefox, a person who allows everything",
      testMatch: "allows.spec.ts",
      use: firefox({ "media.navigator.permission.disabled": true }),
    },
    {
      name: "Firefox, a person who blocked everything",
      testMatch: "blocked.spec.ts",
      use: firefox({
        "permissions.default.camera": BLOCKED,
        "permissions.default.microphone": BLOCKED,
        "permissions.default.geo": BLOCKED,
      }),
    },
    {
      name: "Firefox, a page without https",
      testMatch: "insecure.spec.ts",
      use: {
        ...firefox({ "network.dns.localDomains": "iris.test" }),
        baseURL: "http://iris.test:4173",
      },
    },
    {
      name: "WebKit, a person who was not asked yet",
      testMatch: "wakes.spec.ts",
      use: devices["Desktop Safari"],
    },
    {
      name: "WebKit, a person who refuses everything",
      testMatch: "refuses.spec.ts",
      use: devices["Desktop Safari"],
    },
    {
      name: "WebKit, a person who allowed everything",
      testMatch: "allowed.spec.ts",
      use: {
        ...devices["Desktop Safari"],
        permissions: ["camera", "microphone", "geolocation"],
      },
    },
  ],
  webServer: {
    command: "node tests/browser/server.mjs",
    cwd: "../..",
    url: "http://127.0.0.1:4173",
    timeout: 20_000,
    reuseExistingServer: !isInCi,
  },
});
