import { createMockAdapter } from "src/mock/createMockAdapter";
import { platforms } from "src/mock/platforms";
import { testPermissionAdapter } from "src/testing/testPermissionAdapter";
import type { Adapter } from "src/types/Adapter";
import type { AnySource } from "src/types/internal/AnySource";
import { reportError } from "src/utils/common/reportError";

for (const platform of platforms) {
  testPermissionAdapter(`the mock of ${platform}`, () => {
    const { adapter, app, prompts } = createMockAdapter({
      platform,
      permissions: {
        camera: "askable",
        photos: "askable",
        bluetooth: "unavailable",
      },
    });

    const sources: { [kind: string]: AnySource } = {};
    let listeners = 0;

    for (const [kind, source] of Object.entries<AnySource>(adapter.sources)) {
      sources[kind] = {
        ...source,
        ask: async () => {
          const before = prompts.shown.length;
          const answer = source.ask();

          if (prompts.shown.length > before) {
            await prompts.answer("allow");
          }

          return answer;
        },
      };
    }

    const watched: Adapter = {
      ...adapter,
      sources,
      watch: (look) => {
        const stop = adapter.watch(look);

        listeners += 1;

        return () => {
          stop();
          listeners = 0;
        };
      },
    };

    return {
      adapter: watched,
      prompts: () => prompts.shown.length,
      listeners: () => listeners,
      comeBack: () => {
        app.resume().catch(reportError);
      },
    };
  });
}
