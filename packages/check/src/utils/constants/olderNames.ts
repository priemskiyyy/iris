import type { Kind } from "@priemskiyyy/iris";

type OlderName = {
  name: string;
  /** The last version of the Android SDK that asks for it. */
  until: number;
};

/** What an older Android asks for in place of the name that is used now. */
export const olderNames: Partial<Record<Kind, OlderName>> = {
  photos: { name: "android.permission.READ_EXTERNAL_STORAGE", until: 32 },
  savePhotos: { name: "android.permission.WRITE_EXTERNAL_STORAGE", until: 28 },
  bluetooth: { name: "android.permission.ACCESS_FINE_LOCATION", until: 30 },
};
