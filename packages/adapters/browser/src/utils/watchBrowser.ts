import type { Adapter } from "@priemskiyyy/iris";
import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";
import { reportError } from "src/utils/common/reportError";
import { findStatus } from "src/utils/findStatus";

const NAMES: BrowserName[] = ["camera", "microphone", "geolocation"];

type WatchOptions = {
  look: Parameters<Adapter["watch"]>[0];
  /** A device came or went. */
  plug: () => void;
};

/** Looks when the page is in front again, when a device comes or goes, and when the browser reports a change. */
export const watchBrowser = (
  host: Browser,
  { look, plug }: WatchOptions,
): (() => void) => {
  const { document, navigator } = host;

  if (document === undefined) {
    return () => {};
  }

  const { mediaDevices } = navigator;

  const showPage = () => {
    if (document.visibilityState === "visible") {
      look("returned");
    }
  };

  const focusPage = () => look("returned");

  // Not "changed": a new device says nothing about a block.
  const changeDevices = () => {
    plug();
    look("returned");
  };

  const changePermission = () => look("changed");

  document.addEventListener("visibilitychange", showPage);
  // Chrome shows a page first and gives it the focus a moment later, and names the devices only then.
  host.addEventListener?.("focus", focusPage);
  mediaDevices?.addEventListener?.("devicechange", changeDevices);

  const watched = NAMES.map(async (name) => {
    const status = await findStatus(navigator, name);

    status?.addEventListener("change", changePermission);

    return status;
  });

  return () => {
    document.removeEventListener("visibilitychange", showPage);
    host.removeEventListener?.("focus", focusPage);
    mediaDevices?.removeEventListener?.("devicechange", changeDevices);

    for (const status of watched) {
      status
        .then((found) => found?.removeEventListener("change", changePermission))
        .catch(reportError);
    }
  };
};
