// Lab 1 concepts, with NO Express: http, URL and fs modules, JSON file storage.
// Run with: npm run logs
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.LOG_PORT ?? 4000);
const FILE = process.env.LOG_FILE ?? fileURLToPath(new URL("./logs.json", import.meta.url));

async function readLogs() {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return []; // file not created yet
    throw error;
  }
}

// Writes wait for each other, so two requests cannot overwrite one another
let queue = Promise.resolve();
function addLog(entry) {
  const task = queue.then(async () => {
    const logs = await readLogs();
    const log = { id: logs.length + 1, ...entry, date: new Date().toISOString() };
    logs.push(log);
    await writeFile(FILE, JSON.stringify(logs, null, 2));
    return log;
  });
  queue = task.catch(() => {});
  return task;
}

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk; // the request arrives as a stream of chunks
      if (body.length > 10_000) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, "http://localhost");
    const parts = pathname.split("/").filter(Boolean); // "/logs/3" -> ["logs", "3"]

    if (parts[0] !== "logs" || parts.length > 2) return send(res, 404, { error: "URL not found" });

    if (req.method === "GET" && parts.length === 1) return send(res, 200, await readLogs());

    if (req.method === "GET") {
      const id = Number(parts[1]);
      if (!Number.isInteger(id) || id < 1) return send(res, 400, { error: "Invalid log ID" });
      const log = (await readLogs()).find((item) => item.id === id);
      return log ? send(res, 200, log) : send(res, 404, { error: "Log not found" });
    }

    if (req.method === "POST" && parts.length === 1) {
      let data;
      try {
        data = JSON.parse(await readBody(req));
      } catch {
        return send(res, 400, { error: "Invalid JSON" });
      }
      if (!data?.action || !data?.user) return send(res, 400, { error: "action and user are required" });
      const log = await addLog({ action: String(data.action), user: String(data.user), details: String(data.details ?? "") });
      return send(res, 201, log);
    }

    return send(res, 405, { error: "Method not allowed" });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: "Server error" });
  }
});

// Only this computer can reach the log server
const HOST = process.env.LOG_HOST ?? "127.0.0.1"; // Docker sets this to 0.0.0.0
server.listen(PORT, HOST, () => console.log(`Log server on http://${HOST}:${PORT}/logs`));
