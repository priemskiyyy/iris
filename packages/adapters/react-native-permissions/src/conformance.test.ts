import { testPermissionAdapter } from "@priemskiyyy/iris/testing";
import { createFakePhone } from "src/createFakePhone.fixture";
import { native } from "src/native";
import type { PlatformLike } from "src/types/PlatformLike";

const platforms: PlatformLike[] = [
  { OS: "ios", Version: "26.1" },
  { OS: "android", Version: 36 },
  { OS: "android", Version: 33 },
  { OS: "android", Version: 30 },
  { OS: "android", Version: 28 },
];

for (const platform of platforms) {
  testPermissionAdapter(
    `native() on ${platform.OS} ${platform.Version}`,
    () => {
      const phone = createFakePhone({ platform });

      return {
        adapter: native(phone),
        prompts: () => phone.prompts.length,
        listeners: () => phone.listeners.size,
        comeBack: () => phone.turn("active"),
      };
    },
  );
}
