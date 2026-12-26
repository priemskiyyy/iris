import { withIris } from "@priemskiyyy/iris-expo/plugin";
import { allPermissions } from "./src/permissions.ts";

export default withIris(
  {
    name: "Iris",
    slug: "iris-example",
    version: "0.1.0",
    platforms: ["ios", "android"],
    ios: {
      bundleIdentifier: "dev.iris.example",
      // The app has a button for more photos, so the iPhone does not ask by itself.
      infoPlist: { PHPhotoLibraryPreventAutomaticLimitedAccessAlert: true },
    },
    android: { package: "dev.iris.example" },
    plugins: [
      [
        "react-native-permissions",
        {
          iosPermissions: [
            "AppTrackingTransparency",
            "Bluetooth",
            "Calendars",
            "Camera",
            "Contacts",
            "FaceID",
            "LocationAccuracy",
            "LocationAlways",
            "LocationWhenInUse",
            "Microphone",
            "Motion",
            "PhotoLibrary",
            "PhotoLibraryAddOnly",
            "Reminders",
            "SpeechRecognition",
          ],
        },
      ],
    ],
  },
  { permissions: allPermissions },
);
