import type { Source } from "@priemskiyyy/iris";
import type { Pair } from "src/types/internal/Pair";
import { askExpo } from "src/utils/askExpo";
import { askOnAndroid } from "src/utils/askOnAndroid";
import { doubtBlocks } from "src/utils/doubtBlocks";
import { getAnswer } from "src/utils/getAnswer";
import { isNew } from "src/utils/isNew";

/** A source for a kind that is granted or not, and never in part. */
export const createSource = ({
  get,
  request,
  isAndroid,
  appState,
}: Pair): Source<"camera"> => {
  const createAsking = (ask: Pair["request"]): Source<"camera"> => ({
    read: async () => getAnswer(await askExpo(get)),
    ask: async () => getAnswer(await askExpo(ask)),
  });

  if (!isAndroid) {
    return createAsking(request);
  }

  return doubtBlocks({
    source: createAsking(() => askOnAndroid(appState, { get, request })),
    isNew: async () => isNew(await askExpo(get)),
  });
};
