import { createServer as createHttpServer } from "node:http";
import { fileURLToPath, URL } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

const vite = await createServer({
  root,
  configFile: false,
  appType: "custom",
  // Nothing is edited while the tests run, and a reload would end one in the middle.
  server: {
    middlewareMode: true,
    hmr: false,
    watch: null,
    allowedHosts: ["iris.test"],
  },
  resolve: { alias: { src: `${root}src` } },
});

const PAGE = `<!doctype html>
<html lang="en">
  <head><title>Iris</title></head>
  <body>
    <div id="root">app</div>
    <script type="module" src="/src/client.tsx"></script>
  </body>
</html>`;

// Renders on the server for real, so that the page in the browser has something to match.
const answer = async (request, response) => {
  const { render } = await vite.ssrLoadModule("/src/server.tsx");
  const page = await vite.transformIndexHtml(request.url, PAGE);

  response.setHeader("content-type", "text/html");

  if (request.url === "/forbidden") {
    response.setHeader("permissions-policy", "camera=(), geolocation=()");
  }

  response.end(page.replace("app</div>", () => `${render()}</div>`));
};

createHttpServer((request, response) => {
  vite.middlewares(request, response, () => {
    answer(request, response).catch((error) => {
      response.statusCode = 500;
      response.end(String(error));
    });
  });
}).listen(4173, "127.0.0.1");
