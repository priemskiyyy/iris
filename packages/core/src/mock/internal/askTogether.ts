import type { MockPermission } from "src/mock/internal/MockPermission";
import type { MockPrompts } from "src/mock/internal/MockPrompts";

/** Asks for several with one prompt, as a browser does for the camera and the microphone. */
export const askTogether = async (
  permissions: Record<string, MockPermission>,
  prompts: MockPrompts,
) => {
  const members = Object.entries(permissions);
  const asked = members.filter(([, { canPrompt }]) => canPrompt);
  const isRefused = members.some(([, { isBlocked }]) => isBlocked);

  // Whoever has blocked one of them is not asked about the other.
  if (asked.length > 0 && !isRefused) {
    const reply = await prompts.show(...asked.map(([kind]) => kind));

    for (const [, permission] of asked) {
      permission.reply(reply);
    }
  }

  return Object.fromEntries(
    members.map(([kind, permission]) => {
      permission.admit();

      return [kind, permission.read()];
    }),
  );
};
