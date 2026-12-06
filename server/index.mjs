import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST_DIR = path.resolve(__dirname, "..", "dist");
const COOKIE_NAME = "aqua_bff_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

export function signSession(payload, secret) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySession(token, secret) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!data || typeof data.uid !== "number" || typeof data.exp !== "number") return null;
    if (Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function readBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(payload);
}

export function createBffServer(options = {}) {
  const distDir = path.resolve(options.distDir || DEFAULT_DIST_DIR);
  const odooBaseUrl = (options.odooBaseUrl || process.env.ODOO_BASE_URL || "http://127.0.0.1:8079").replace(/\/$/, "");
  const odooDb = options.odooDb || process.env.ODOO_DB || "shrimp_ledger";
  const apiKey = (options.apiKey ?? process.env.AQUA_API_KEY ?? "").trim();
  const sessionSecret =
    options.sessionSecret ||
    process.env.AQUA_BFF_SESSION_SECRET ||
    crypto.randomBytes(32).toString("hex");

  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = urlObj.pathname;

      // 1. BFF Auth endpoints
      if (pathname === "/api/bff/session" && req.method === "GET") {
        const cookies = parseCookies(req.headers.cookie);
        const session = verifySession(cookies[COOKIE_NAME], sessionSecret);
        if (!session) {
          return sendJson(res, 401, { authenticated: false });
        }
        return sendJson(res, 200, {
          authenticated: true,
          user: { uid: session.uid, name: session.name, username: session.username },
        });
      }

      if (pathname === "/api/bff/logout" && req.method === "POST") {
        return sendJson(
          res,
          200,
          { authenticated: false },
          { "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` },
        );
      }

      if (pathname === "/api/bff/login" && req.method === "POST") {
        const raw = await readBody(req);
        let parsed = {};
        try {
          parsed = JSON.parse(raw.toString("utf8") || "{}");
        } catch {
          return sendJson(res, 400, { status: "error", message: "Invalid JSON body." });
        }
        const login = String(parsed.login || "").trim();
        const password = String(parsed.password || "");
        if (!login || !password) {
          return sendJson(res, 400, { status: "error", message: "Login and password are required." });
        }

        const authResp = await fetch(`${odooBaseUrl}/web/session/authenticate`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Odoo-Database": odooDb },
          body: JSON.stringify({
            jsonrpc: "2.0",
            params: { db: odooDb, login, password },
          }),
        });
        const authJson = await authResp.json().catch(() => ({}));
        const uid = authJson?.result?.uid;
        if (!authResp.ok || !uid) {
          return sendJson(res, 401, { status: "unauthorized", message: "Invalid Odoo credentials." });
        }

        const token = signSession(
          {
            uid: Number(uid),
            name: String(authJson.result.name || login),
            username: String(authJson.result.username || login),
            exp: Date.now() + SESSION_TTL_MS,
          },
          sessionSecret,
        );
        return sendJson(
          res,
          200,
          {
            authenticated: true,
            user: { uid: Number(uid), name: authJson.result.name || login, username: login },
          },
          {
            "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
          },
        );
      }

      // 2. Protected /api/v1/aqua/* reverse proxy (injects server-side AQUA_API_KEY)
      if (pathname.startsWith("/api/v1/aqua/")) {
        const cookies = parseCookies(req.headers.cookie);
        const session = verifySession(cookies[COOKIE_NAME], sessionSecret);
        if (!session) {
          return sendJson(res, 401, {
            status: "unauthorized",
            message: "Authentication required. Sign in via /api/bff/login.",
          });
        }
        if (!apiKey) {
          return sendJson(res, 503, {
            status: "misconfigured",
            message: "Server AQUA_API_KEY is not configured.",
          });
        }

        const bodyBuf =
          req.method && !["GET", "HEAD"].includes(req.method.toUpperCase())
            ? await readBody(req, 128 * 1024)
            : undefined;
        const upstreamHeaders = {
          "X-Aqua-Api-Key": apiKey,
          "X-Odoo-Database": odooDb,
        };
        if (req.headers["content-type"]) {
          upstreamHeaders["Content-Type"] = req.headers["content-type"];
        }
        const upstreamResp = await fetch(`${odooBaseUrl}${req.url}`, {
          method: req.method,
          headers: upstreamHeaders,
          body: bodyBuf && bodyBuf.length > 0 ? bodyBuf : undefined,
        });
        const respBuf = Buffer.from(await upstreamResp.arrayBuffer());
        res.writeHead(upstreamResp.status, {
          "Content-Type": upstreamResp.headers.get("content-type") || "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(respBuf);
        return;
      }

      // 3. Static SPA serving from dist/
      const cleanRel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const candidate = path.resolve(distDir, cleanRel);
      const safeFile =
        candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
          ? candidate
          : path.join(distDir, "index.html");

      if (!fs.existsSync(safeFile)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("dist/ not built yet. Run npm run build first.");
        return;
      }
      const ext = path.extname(safeFile).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(safeFile).pipe(res);
    } catch (err) {
      const code = err?.statusCode || 500;
      sendJson(res, code, { status: "error", message: err?.message || "Internal BFF error" });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 8080);
  const server = createBffServer();
  server.listen(port, host, () => {
    console.log(`Tambakflow BFF listening on http://${host}:${port}`);
  });
}
