import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createBffServer } from "./index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "..", "dist");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

test("BFF blocks unauthenticated /api/v1/aqua/*, authenticates via Odoo, and injects server-side AQUA_API_KEY", async () => {
  const SERVER_SECRET_KEY = "bff-server-only-key-never-in-dist-98765";
  let lastSeenUpstreamApiKey = null;

  // Mock Odoo backend
  const mockOdoo = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.url === "/web/session/authenticate") {
        const parsed = JSON.parse(body || "{}");
        if (parsed?.params?.login === "demo" && parsed?.params?.password === "valid-pw") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ jsonrpc: "2.0", result: { uid: 7, name: "Demo User", username: "demo" } }));
        } else {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ jsonrpc: "2.0", result: { uid: false } }));
        }
        return;
      }
      if (req.url === "/api/v1/aqua/dashboard") {
        lastSeenUpstreamApiKey = req.headers["x-aqua-api-key"] || null;
        if (lastSeenUpstreamApiKey !== SERVER_SECRET_KEY) {
          res.writeHead(401, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "unauthorized" }));
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ site_code: "SITE-NORTH-01", ponds: [] }));
        return;
      }
      res.writeHead(404);
      res.end();
    });
  });

  const odooUrl = await listen(mockOdoo);
  const bff = createBffServer({
    distDir: DIST_DIR,
    odooBaseUrl: odooUrl,
    odooDb: "test_db",
    apiKey: SERVER_SECRET_KEY,
    sessionSecret: "test-session-secret-32-chars-minimum",
  });
  const bffUrl = await listen(bff);

  try {
    // 1. Unauthenticated call is strictly refused with 401
    const unauth = await fetch(`${bffUrl}/api/v1/aqua/dashboard`);
    assert.equal(unauth.status, 401);

    // 2. Tampered cookie is refused with 401
    const tampered = await fetch(`${bffUrl}/api/v1/aqua/dashboard`, {
      headers: { Cookie: "aqua_bff_session=eyJ1aWQiOjF9.invalid-sig" },
    });
    assert.equal(tampered.status, 401);

    // 3. Invalid credentials refused with 401
    const badLogin = await fetch(`${bffUrl}/api/bff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "demo", password: "wrong" }),
    });
    assert.equal(badLogin.status, 401);

    // 4. Valid login issues HttpOnly signed cookie -> proxied API succeeds with injected key
    const goodLogin = await fetch(`${bffUrl}/api/bff/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: "demo", password: "valid-pw" }),
    });
    assert.equal(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get("set-cookie") || "";
    assert.match(setCookie, /aqua_bff_session=/);
    assert.match(setCookie, /HttpOnly/i);
    const cookiePair = setCookie.split(";")[0];

    const authed = await fetch(`${bffUrl}/api/v1/aqua/dashboard`, {
      headers: { Cookie: cookiePair, "X-Aqua-Api-Key": "client-spoofed-key" },
    });
    assert.equal(authed.status, 200);
    const data = await authed.json();
    assert.equal(data.site_code, "SITE-NORTH-01");
    assert.equal(lastSeenUpstreamApiKey, SERVER_SECRET_KEY, "BFF must inject server-side AQUA_API_KEY");
  } finally {
    bff.close();
    mockOdoo.close();
  }
});

test("Built dist/ bundle contains zero VITE_AQUA_API_KEY or X-Aqua-Api-Key references", () => {
  assert.ok(fs.existsSync(DIST_DIR), "dist/ must be built before running BFF tests");
  const stack = [DIST_DIR];
  let filesScanned = 0;
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (/\.(js|mjs|html|css)$/.test(entry.name)) {
        filesScanned++;
        const txt = fs.readFileSync(full, "utf8");
        assert.equal(txt.includes("VITE_AQUA_API_KEY"), false, `VITE_AQUA_API_KEY leaked into ${full}`);
        assert.equal(txt.includes("X-Aqua-Api-Key"), false, `X-Aqua-Api-Key header leaked into ${full}`);
      }
    }
  }
  assert.ok(filesScanned > 0, "Expected built asset files in dist/");
});
