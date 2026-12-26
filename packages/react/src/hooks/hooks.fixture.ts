import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import type { MockOptions, Platform } from "@priemskiyyy/iris/mock";

type Start = MockOptions<"camera" | "photos">["permissions"];

type GalleryOptions = {
  platform?: Platform;
  camera?: Start["camera"];
  photos?: Start["photos"];
};

/** An app with a camera and a gallery, over a mock that nobody has touched yet. */
export const createGallery = ({
  platform = "ios",
  camera = "askable",
  photos = "askable",
}: GalleryOptions = {}) => {
  const mock = createMockAdapter({ platform, permissions: { camera, photos } });

  const iris = new Iris({
    permissions: {
      camera: permission({ reason: "Take a picture" }),
      photos: permission({ reason: "Show your gallery" }),
    },
    adapter: mock.adapter,
  });

  return { ...mock, iris };
};
