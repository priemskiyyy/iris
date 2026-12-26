import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "src/App";
import { adapter, iris } from "src/iris";
import { seen } from "src/seen";

declare global {
  interface Window {
    adapter: typeof adapter;
    iris: typeof iris;
    seen: typeof seen;
  }
}

window.adapter = adapter;
window.iris = iris;
window.seen = seen;

const { geolocation } = navigator;

// Without https there are no media devices, whatever the types say.
if (window.isSecureContext) {
  const { mediaDevices } = navigator;
  const open = mediaDevices.getUserMedia.bind(mediaDevices);

  mediaDevices.getUserMedia = async (constraints) => {
    seen.opened += 1;

    const stream = await open(constraints);

    seen.tracks.push(...stream.getTracks());

    return stream;
  };
}

const locate = geolocation.getCurrentPosition.bind(geolocation);

geolocation.getCurrentPosition = (...request) => {
  seen.located += 1;
  locate(...request);
};

const root = document.getElementById("root");

if (root === null) {
  throw new Error("The page has no root.");
}

// Started before the page wakes up, on purpose: it must still match what the server sent.
await iris.start();

hydrateRoot(
  root,
  <StrictMode>
    <App />
  </StrictMode>,
  {
    onRecoverableError: (error) => {
      seen.mismatches.push(String(error));
    },
  },
);
