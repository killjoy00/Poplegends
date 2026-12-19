// Deploy behind HTTPS with a persistent private volume. One writer process per directory.
import { createServer } from "node:http";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

class PayloadTooLargeError extends Error {
  constructor() {
    super("Payload too large");
  }
}

export async function createCloudSaveServer(options = {}) {
  const dir = resolve(options.dir || process.env.SAVE_DIR || "./save-data");
  const corsOrigin = options.corsOrigin ?? process.env.CORS_ORIGIN ?? "*";
  const maxBytes = Number(options.maxBytes || process.env.MAX_BODY_BYTES || 2_100_000);
  const maxSaves = Number(options.maxSaves || process.env.MAX_SAVES || 10_000);
  const rateLimitPerMin = Number(options.rateLimitPerMin ?? process.env.RATE_LIMIT_PER_MIN ?? 60);
  const requestTimeoutMs = Number(options.requestTimeoutMs || 15_000);
  const locks = new Map();
  const requests = new Map();

  await mkdir(dir, { recursive: true, mode: 0o700 });
  const knownIds = new Set(
    (await readdir(dir)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5))
  );

  function headers(extra = {}) {
    return {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      ...extra,
    };
  }

  function reply(res, status, value) {
    if (status === 204) {
      res.writeHead(204, headers());
      res.end();
      return;
    }
    res.writeHead(status, headers({ "Content-Type": "application/json" }));
    res.end(JSON.stringify(value));
  }

  function rateLimited(req) {
    if (!Number.isFinite(rateLimitPerMin) || rateLimitPerMin <= 0) return false;
    const now = Date.now();
    const key = req.socket?.remoteAddress || "unknown";
    const cutoff = now - 60_000;
    const timestamps = (requests.get(key) || []).filter((t) => t > cutoff);
    if (timestamps.length >= rateLimitPerMin) {
      requests.set(key, timestamps);
      return true;
    }
    timestamps.push(now);
    requests.set(key, timestamps);
    if (requests.size > 10_000) {
      for (const [ip, list] of requests) {
        if (!list.some((t) => t > cutoff)) requests.delete(ip);
      }
    }
    return false;
  }

  async function read(path) {
    try {
      return JSON.parse(await readFile(path, "utf8"));
    } catch (e) {
      if (e.code === "ENOENT") return null;
      throw e;
    }
  }

  async function readBody(req) {
    let total = 0;
    const chunks = [];
    for await (const chunk of req) {
      total += chunk.length;
      if (total > maxBytes) {
        req.resume();
        throw new PayloadTooLargeError();
      }
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        reply(res, 204);
        return;
      }
      if (rateLimited(req)) {
        res.writeHead(429, headers({ "Content-Type": "application/json", "Retry-After": "60" }));
        res.end(JSON.stringify({ error: "Too many requests" }));
        return;
      }
      const match = /^\/save\/([A-Za-z0-9_-]{43})$/.exec(req.url || "");
      if (!match) {
        reply(res, 404, {});
        return;
      }
      const id = match[1];
      const path = resolve(dir, id + ".json");
      if (req.method === "GET") {
        const data = await read(path);
        reply(res, data ? 200 : 404, data || {});
        return;
      }
      if (req.method !== "PUT") {
        res.writeHead(
          405,
          headers({ "Content-Type": "application/json", Allow: "GET, PUT, OPTIONS" })
        );
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }
      const data = await readBody(req);
      const envelope = data?.envelope;
      if (
        !Number.isInteger(data?.revision) ||
        data.revision < 0 ||
        envelope?.version !== 1 ||
        !/^[-_A-Za-z0-9]{16}$/.test(envelope.iv || "") ||
        typeof envelope.ciphertext !== "string" ||
        envelope.ciphertext.length > 2_000_000 ||
        !/^[-_A-Za-z0-9]+$/.test(envelope.ciphertext)
      ) {
        reply(res, 400, { error: "Invalid save envelope" });
        return;
      }
      const previous = locks.get(id) || Promise.resolve();
      let release;
      const next = new Promise((r) => (release = r));
      locks.set(id, next);
      await previous;
      try {
        const old = await read(path);
        const revision = old?.revision || 0;
        if (!old && knownIds.size >= maxSaves) {
          reply(res, 507, { error: "Storage capacity reached" });
          return;
        }
        if (data.revision !== revision) {
          reply(res, 409, { revision });
          return;
        }
        const value = { revision: revision + 1, envelope };
        await writeFile(path + ".tmp", JSON.stringify(value), { mode: 0o600 });
        await rename(path + ".tmp", path);
        knownIds.add(id);
        reply(res, 200, { revision: value.revision });
      } finally {
        release();
        if (locks.get(id) === next) locks.delete(id);
      }
    } catch (e) {
      if (e instanceof PayloadTooLargeError) {
        reply(res, 413, { error: "Payload too large" });
        return;
      }
      reply(res, 400, { error: "Invalid request" });
    }
  });

  server.requestTimeout = requestTimeoutMs;
  server.headersTimeout = Math.min(requestTimeoutMs, 10_000);
  server.keepAliveTimeout = 5_000;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || "0.0.0.0";
  const server = await createCloudSaveServer();
  server.listen(port, host, () => console.log("Encrypted save service on " + port));
}
