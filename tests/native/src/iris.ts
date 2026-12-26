import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { createSimulator } from "@priemskiyyy/iris-devtools";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

export const createPhone = () => {
  const phone = createMockAdapter({
    platform: "android",
    permissions: { camera: "askable", photos: "granted" },
  });

  const simulator = createSimulator(phone.adapter);
  const iris = new Iris({ permissions, adapter: simulator.adapter });

  return { iris, phone, simulator };
};

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: ReturnType<typeof createPhone>["iris"];
  }
}
