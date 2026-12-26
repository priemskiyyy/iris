import { testPermissionAdapter } from "@priemskiyyy/iris/testing";
import { browser } from "src/browser";
import { createFakeBrowser } from "src/createFakeBrowser.fixture";

testPermissionAdapter("browser()", () => {
  const { host, prompts, listeners, comeBack } = createFakeBrowser();

  return {
    adapter: browser(host),
    prompts: () => prompts.length,
    listeners: () => listeners.size,
    comeBack,
  };
});

testPermissionAdapter("browser() in Safari", () => {
  const { host, prompts, listeners, comeBack } = createFakeBrowser({
    admits: "no block",
  });

  return {
    adapter: browser(host),
    prompts: () => prompts.length,
    listeners: () => listeners.size,
    comeBack,
  };
});

testPermissionAdapter("browser() without the Permissions API", () => {
  const { host, prompts, listeners, comeBack } = createFakeBrowser({
    admits: "nothing",
    devices: ["audioinput"],
  });

  return {
    adapter: browser(host),
    prompts: () => prompts.length,
    listeners: () => listeners.size,
    comeBack,
  };
});
