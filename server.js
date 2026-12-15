/* ==========================================================================
   GadCinema — Backend Server (Static + Secure TMDB Proxy + Public Config)
   Keeps TMDB_API_KEY / TMDB_READ_TOKEN strictly on the server via .env.
   ========================================================================== */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = __dirname;

// Simple .env loader (zero external dependencies)
function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, ".env"));

const PORT = Number(process.env.PORT || 3000);
const TMDB_API_BASE = (process.env.TMDB_API_BASE || "https://api.themoviedb.org/3").replace(/\/+$/, "");
const TMDB_API_KEY = (process.env.TMDB_API_KEY || "").trim();
const TMDB_READ_TOKEN = (process.env.TMDB_READ_TOKEN || "").trim();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

// Bounded server-side TTL cache for TMDB responses (15 minutes)
const tmdbCache = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

function getCached(key) {
  const entry = tmdbCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    tmdbCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  if (tmdbCache.size > 400) {
    const firstKey = tmdbCache.keys().next().value;
    tmdbCache.delete(firstKey);
  }
  tmdbCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

async function handleTmdbProxy(reqUrl, res) {
  if (!TMDB_API_KEY && !TMDB_READ_TOKEN) {
    return sendJson(res, 503, {
      error: "TMDB_NOT_CONFIGURED",
      fallback: true
    });
  }

  // Strip "/api/tmdb/" prefix safely and disallow path traversal
  const tmdbEndpoint = reqUrl.pathname.replace(/^\/api\/tmdb\/+/, "");
  if (!tmdbEndpoint || tmdbEndpoint.includes("..")) {
    return sendJson(res, 400, { error: "Invalid TMDB endpoint" });
  }

  const forwardParams = new URLSearchParams(reqUrl.searchParams);
  // Never accept client-supplied api_key override
  forwardParams.delete("api_key");
  if (!forwardParams.has("language")) {
    forwardParams.set("language", "ru-RU");
  }

  const cacheKey = `${tmdbEndpoint}?${forwardParams.toString()}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return sendJson(res, 200, cached);
  }

  if (TMDB_API_KEY && !TMDB_READ_TOKEN) {
    forwardParams.set("api_key", TMDB_API_KEY);
  }

  const targetUrl = `${TMDB_API_BASE}/${tmdbEndpoint}?${forwardParams.toString()}`;
  const headers = { Accept: "application/json" };
  if (TMDB_READ_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_READ_TOKEN}`;
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers,
      signal: AbortSignal.timeout(10000)
    });
    const text = await upstream.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }

    if (!upstream.ok) {
      return sendJson(res, upstream.status, {
        error: json?.status_message || `TMDB HTTP ${upstream.status}`,
        status_code: upstream.status,
        fallback: true
      });
    }

    setCached(cacheKey, json);
    return sendJson(res, 200, json);
  } catch (err) {
    return sendJson(res, 502, {
      error: err.message || "TMDB upstream unavailable",
      fallback: true
    });
  }
}

function serveStaticFile(pathname, res) {
  let cleanPath = decodeURIComponent(pathname);
  if (cleanPath === "/") cleanPath = "/index.html";

  // Block access to server/env/git files
  const blocked = ["/server.js", "/package.json", "/.env", "/.env.example", "/.gitignore"];
  if (
    blocked.includes(cleanPath) ||
    cleanPath.startsWith("/.git") ||
    cleanPath.includes("..")
  ) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  let filePath = path.join(ROOT_DIR, cleanPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback to index.html for unknown non-asset paths
    filePath = path.join(ROOT_DIR, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function createServer() {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (reqUrl.pathname === "/api/config") {
      // Only public non-secret configuration is exposed to the browser
      return sendJson(res, 200, {
        tmdbAvailable: Boolean(TMDB_API_KEY || TMDB_READ_TOKEN)
      });
    }

    if (reqUrl.pathname.startsWith("/api/tmdb/")) {
      return handleTmdbProxy(reqUrl, res);
    }

    if (reqUrl.pathname === "/api/health") {
      return sendJson(res, 200, { ok: true });
    }

    return serveStaticFile(reqUrl.pathname, res);
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`GadCinema server listening on http://127.0.0.1:${PORT}`);
    console.log(`TMDB server proxy: ${TMDB_API_KEY || TMDB_READ_TOKEN ? "CONFIGURED" : "NOT CONFIGURED (using fallback cache)"}`);
  });
}

module.exports = { createServer };
