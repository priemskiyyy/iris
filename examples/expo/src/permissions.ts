import { permission } from "@priemskiyyy/iris";

/** What both SDKs know. */
export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  microphone: permission({ reason: "Record a message for the guests" }),
  location: permission({ reason: "Show the way to the door" }),
  backgroundLocation: permission({ reason: "Open the door when you arrive" }),
  photos: permission({ reason: "Show the pictures of the evening" }),
  contacts: permission({ reason: "Invite the people you know" }),
  calendar: permission({ reason: "Write the evening into your calendar" }),
  reminders: permission({ reason: "Remind you of the evening" }),
  motion: permission({ reason: "Count the steps on the dance floor" }),
  tracking: permission({ reason: "Show ads for other evenings" }),
};

/** What only react-native-permissions has comes on top. */
export const allPermissions = {
  ...permissions,
  savePhotos: permission({ reason: "Save the pictures of the evening" }),
  speech: permission({ reason: "Search with your voice" }),
  bluetooth: permission({ reason: "Find the door" }),
  faceId: permission({ reason: "Keep your tickets to yourself" }),
};
