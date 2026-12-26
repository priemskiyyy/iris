import { askTogether } from "src/mock/internal/askTogether";
import { BEHAVIORS } from "src/mock/internal/behaviors";
import { MockPermission } from "src/mock/internal/MockPermission";
import { MockPrompts } from "src/mock/internal/MockPrompts";
import { waitForMicrotasks } from "src/mock/internal/waitForMicrotasks";
import type { Cause } from "src/types/Cause";
import type { AnySource } from "src/types/internal/AnySource";
import type { Mock } from "src/types/mock/Mock";
import type { MockOptions } from "src/types/mock/MockOptions";

/**
 * Makes a platform and the person who uses it, for tests, previews and the
 * panel in development.
 *
 * @example
 * ```ts
 * const { adapter, prompts } = createMockAdapter({
 *   permissions: { camera: "askable" },
 * });
 *
 * const answer = new Iris({ permissions, adapter }).permission("camera").ensure();
 *
 * await prompts.answer("allow");
 * await answer;
 * ```
 */
export function createMockAdapter<const TKind extends string>(
  options: MockOptions<TKind>,
): Mock<TKind>;

export function createMockAdapter({
  permissions,
  platform = "ios",
}: MockOptions<string>): Mock<string> {
  const behavior = BEHAVIORS[platform];
  const listeners = new Set<(cause: Cause) => void>();
  const phone = new Map<string, MockPermission>();
  const sources: { [kind: string]: AnySource } = {};
  const prompts = new MockPrompts();

  const tell = (cause: Cause) => {
    for (const look of [...listeners]) {
      look(cause);
    }
  };

  const comeBack = async () => {
    tell("returned");
    await waitForMicrotasks();
  };

  for (const [kind, truth] of Object.entries(permissions)) {
    const permission = new MockPermission(platform, truth);
    const isChangedInSettings = behavior.changedInSettings.includes(kind);

    phone.set(kind, permission);
    sources[kind] = {
      read: async () => permission.read(),
      ask: async () => {
        if (permission.canPrompt) {
          permission.reply(await prompts.show(kind));
        }

        permission.admit();

        return permission.read();
      },
      change: async () => {
        if (permission.isPartial && !isChangedInSettings) {
          permission.replyToChange(await prompts.show(kind));
        }

        return permission.read();
      },
    };
  }

  const findTogether = (wanted: string[]) => {
    const permissions: Record<string, MockPermission> = {};

    for (const kind of behavior.together) {
      const permission = phone.get(kind);

      if (permission === undefined || !wanted.includes(kind)) {
        return undefined;
      }

      permissions[kind] = permission;
    }

    return {
      kinds: Object.keys(permissions),
      ask: () => askTogether(permissions, prompts),
    };
  };

  return {
    adapter: {
      name: `mock ${platform}`,
      native: undefined,
      sources,
      settings: behavior.settings,
      ...(behavior.together.length > 0 && { together: findTogether }),
      watch: (look) => {
        listeners.add(look);

        return () => {
          listeners.delete(look);
        };
      },
    },
    prompts: {
      shown: prompts.shown,
      answer: async (reply) => {
        await waitForMicrotasks();
        prompts.close(reply);
        await waitForMicrotasks();
        await comeBack();
      },
    },
    settings: {
      change: async (changes) => {
        for (const [kind, truth] of Object.entries(changes)) {
          if (truth !== undefined) {
            phone.get(kind)?.change(truth);
          }
        }

        if (behavior.reportsChanges) {
          tell("changed");
        }

        await comeBack();
      },
    },
    app: { resume: comeBack },
  };
}
