import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

export const adapter = browser();

export const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Show you in the call" }),
    microphone: permission({ reason: "Let the others hear you" }),
    location: permission({ reason: "Show the map" }),
    photos: permission({ reason: "Show your gallery" }),
  },
  adapter,
});

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof iris;
  }
}
