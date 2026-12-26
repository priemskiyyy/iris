import type { Browser } from "src/types/Browser";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import type { Admissions } from "src/utils/Admissions";
import { explainRefusal } from "src/utils/explainRefusal";
import { findStatus } from "src/utils/findStatus";
import { queryPermission } from "src/utils/queryPermission";

type Geolocation = NonNullable<Browser["navigator"]["geolocation"]>;

const REFUSED = 1;
const TIMED_OUT = 3;

/** Chrome counts the time that the person looks at the prompt, so this is how often it may run out: for a minute. */
const MOST_CALLS = 6;

/** Nobody needs the place itself, so an old one will do. With a timeout of 0 Chrome gives up before the person can answer. */
const OPTIONS = { maximumAge: Infinity, timeout: 10_000 };

const find = (geolocation: Geolocation) =>
  new Promise<number | null>((resolve) => {
    geolocation.getCurrentPosition(
      () => resolve(null),
      (error) => resolve(error.code),
      OPTIONS,
    );
  });

/** Asks for the place, because the web has no other way to ask whether one may. */
export const askLocation = async (
  navigator: Browser["navigator"],
  admissions: Admissions,
): Promise<PlainAnswer> => {
  const { geolocation } = navigator;

  if (geolocation === undefined) {
    return { status: "unavailable" };
  }

  const isPromptOpen = async () => {
    const status = await findStatus(navigator, "geolocation");

    return status?.state === "prompt";
  };

  let code = await find(geolocation);

  // Another call joins the prompt that is open, and hears what the person says.
  for (let calls = 1; calls < MOST_CALLS && code === TIMED_OUT; calls += 1) {
    if (!(await isPromptOpen())) {
      break;
    }

    code = await find(geolocation);
  }

  if (code === REFUSED) {
    return explainRefusal(navigator, "geolocation");
  }

  if (code === TIMED_OUT) {
    return queryPermission(navigator, "geolocation");
  }

  // A place that could not be found was still allowed.
  return admissions.confirm("geolocation");
};
