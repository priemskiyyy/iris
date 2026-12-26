import { testPermissionAdapter } from "@priemskiyyy/iris/testing";
import { createFakeExpo, GRANTED } from "src/createFakeExpo.fixture";
import { expo } from "src/expo";
import type { ExpoResponse } from "src/types/ExpoResponse";
import type { PlatformLike } from "src/types/PlatformLike";

const PART: ExpoResponse = { ...GRANTED, accessPrivileges: "limited" };

const platforms: PlatformLike[] = [{ OS: "ios" }, { OS: "android" }];

const setUp = (platform: PlatformLike, reply: ExpoResponse) => {
  const phone = createFakeExpo(reply);

  return {
    adapter: expo({ ...phone, platform }),
    prompts: () => phone.prompts.length,
    listeners: () => phone.listeners.size,
    comeBack: () => phone.turn("active"),
  };
};

for (const platform of platforms) {
  testPermissionAdapter(`expo() on ${platform.OS}`, () =>
    setUp(platform, GRANTED),
  );

  testPermissionAdapter(
    `expo() on ${platform.OS} for a person who allows a part`,
    () => setUp(platform, PART),
  );
}
