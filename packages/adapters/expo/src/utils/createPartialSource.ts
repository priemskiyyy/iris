import type { Answer, Source } from "@priemskiyyy/iris";
import type { ExpoResponse } from "src/types/ExpoResponse";
import type { Pair } from "src/types/internal/Pair";
import { askExpo } from "src/utils/askExpo";
import { askOnAndroid } from "src/utils/askOnAndroid";
import { doubtBlocks } from "src/utils/doubtBlocks";
import { getAnswer } from "src/utils/getAnswer";
import { isNew } from "src/utils/isNew";
import { isPart } from "src/utils/isPart";
import { waitForAnswer } from "src/utils/waitForAnswer";

type PartialPair = Pair & {
  /** Lets the person choose another part, or all of it. */
  change: () => Promise<unknown>;
};

const getPartialAnswer = (response: ExpoResponse | null): Answer<"photos"> => {
  if (response?.granted === true && isPart(response)) {
    return { status: "limited" };
  }

  return getAnswer(response);
};

/** A source for a kind that can be granted in part. */
export const createPartialSource = ({
  get,
  request,
  change,
  isAndroid,
  appState,
}: PartialPair): Source<"photos" | "contacts" | "location"> => {
  const read = async () => getPartialAnswer(await askExpo(get));

  const createAsking = (
    ask: PartialPair["request"],
    choose: PartialPair["change"],
  ): Source<"photos" | "contacts" | "location"> => ({
    read,
    ask: async () => getPartialAnswer(await askExpo(ask)),
    change: async () => {
      await choose();

      return read();
    },
  });

  if (!isAndroid) {
    return createAsking(request, change);
  }

  return doubtBlocks({
    source: createAsking(
      () => askOnAndroid(appState, { get, request }),
      () => waitForAnswer(appState, change),
    ),
    isNew: async () => isNew(await askExpo(get)),
  });
};
