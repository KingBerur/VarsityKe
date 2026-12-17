const { app, BrowserWindow, shell } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function sendFile(response, filePath, statusCode = 200) {
  response.writeHead(statusCode, {
    "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": path.extname(filePath) === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
  });
  fs.createReadStream(filePath).pipe(response);
}

function createStaticServer(webRoot) {
  return http.createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    const filePath = path.resolve(webRoot, `.${pathname}`);
    if (filePath !== webRoot && !filePath.startsWith(`${webRoot}${path.sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    let candidate = filePath;
    try {
      if (fs.statSync(candidate).isDirectory()) candidate = path.join(candidate, "index.html");
    } catch {
      if (!path.extname(candidate)) candidate = path.join(candidate, "index.html");
    }

    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      if (request.method === "HEAD") {
        response.writeHead(200, { "Content-Type": MIME_TYPES[path.extname(candidate).toLowerCase()] || "application/octet-stream" }).end();
      } else {
        sendFile(response, candidate);
      }
      return;
    }

    const notFound = path.join(webRoot, "404.html");
    if (fs.existsSync(notFound)) sendFile(response, notFound, 404);
    else response.writeHead(404).end("Not found");
  });
}

async function createWindow(origin) {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 760,
    minHeight: 600,
    title: "VarsityKe",
    backgroundColor: "#000000",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(origin)) return;
    event.preventDefault();
    shell.openExternal(url);
  });

  await window.loadURL(origin);
  return window;
}

let staticServer;

app.whenReady().then(async () => {
  const webRoot = app.isPackaged
    ? path.join(process.resourcesPath, "web")
    : path.resolve(__dirname, "..", "out");

  if (!fs.existsSync(path.join(webRoot, "index.html"))) {
    throw new Error(`Web export not found at ${webRoot}. Run the production build first.`);
  }

  staticServer = createStaticServer(webRoot);
  staticServer.listen(0, "127.0.0.1", async () => {
    const address = staticServer.address();
    const origin = `http://127.0.0.1:${address.port}`;
    await createWindow(origin);
  });
});

app.on("before-quit", () => staticServer?.close());

app.on("window-all-closed", () => {
  app.quit();
});
