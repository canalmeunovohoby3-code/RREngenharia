// Servidor local de desenvolvimento: serve os arquivos estáticos do site,
// o painel /admin e executa as funções de /api com a mesma lógica da Vercel.
// Uso: npm run dev  (porta 3000 por padrão)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 3000);

function loadEnvFile(fileName) {
  const file = path.join(root, fileName);
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, "utf8");
  content.split(/\r?\n/).forEach(function (line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const index = trimmed.indexOf("=");
    if (index === -1) return;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  });
}
loadEnvFile(".env.local");
loadEnvFile(".env");

const apiRoutes = {
  "/api/media": "api/media.mjs",
  "/api/admin/login": "api/admin/login.mjs",
  "/api/admin/logout": "api/admin/logout.mjs",
  "/api/admin/session": "api/admin/session.mjs",
  "/api/admin/media": "api/admin/media.mjs",
  "/api/admin/upload": "api/admin/upload.mjs"
};
const handlerCache = new Map();

async function getHandler(route) {
  if (!handlerCache.has(route)) {
    const mod = await import(pathToFileURL(path.join(root, apiRoutes[route])).href);
    handlerCache.set(route, mod.default);
  }
  return handlerCache.get(route);
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon"
};

const blockedPrefixes = ["/.git", "/node_modules", "/scripts", "/lib", "/api", "/admin/src", "/.env", "/package", "/vercel.json"];
const blockedFiles = ["/.gitignore", "/package.json", "/package-lock.json", "/vercel.json"];

function isBlockedPath(pathname) {
  if (blockedFiles.includes(pathname)) return true;
  return blockedPrefixes.some(function (prefix) {
    return pathname === prefix || pathname.startsWith(prefix + "/") || pathname.startsWith(prefix + ".");
  });
}

function readRequestBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
    req.on("error", reject);
  });
}

const server = http.createServer(async function (req, res) {
  try {
    const url = new URL(req.url, "http://localhost");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.statusCode = 400; res.end("Bad Request"); return;
    }

    if (pathname.startsWith("/api/")) {
      const route = pathname.replace(/\/$/, "");
      if (!apiRoutes[route]) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Rota não encontrada." }));
        return;
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        const raw = await readRequestBody(req);
        const contentType = String(req.headers["content-type"] || "");
        if (contentType.includes("application/json")) {
          try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = raw; }
        } else {
          req.body = raw;
        }
      }
      req.query = Object.fromEntries(url.searchParams.entries());
      const handler = await getHandler(route);
      await handler(req, res);
      if (!res.writableEnded) res.end();
      return;
    }

    if (pathname === "/admin" || pathname === "/admin/") pathname = "/admin/index.html";
    if (pathname === "/") pathname = "/index.html";
    if (isBlockedPath(pathname)) { res.statusCode = 404; res.end("Not found"); return; }

    const filePath = path.resolve(root, "." + pathname);
    if (!filePath.startsWith(root + path.sep) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end("Not found");
      return;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error("[dev-server] error:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    if (!res.writableEnded) res.end(JSON.stringify({ error: "Erro interno no servidor de desenvolvimento." }));
  }
});

server.listen(port, "127.0.0.1", function () {
  console.log(`Dev server RR Engenharia: http://127.0.0.1:${port}/  |  Admin: http://127.0.0.1:${port}/admin`);
  console.log("Blob (OIDC/store) configurado:", Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN));
  console.log("Webhook do Blob configurado:", Boolean(process.env.BLOB_WEBHOOK_PUBLIC_KEY));
  console.log("Auth configurado:", Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD_HASH && process.env.SESSION_SECRET));
});
