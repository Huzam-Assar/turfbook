// Member 1: admin reads the activity log from the Node.js log server
import { HttpError, requireUser, route } from "@/lib/api";

export const GET = route(async (req) => {
  await requireUser(req, ["admin"]);
  try {
    const res = await fetch(`${process.env.LOG_SERVER_URL ?? "http://127.0.0.1:4000"}/logs`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) throw new Error();
    const logs = (await res.json()) as unknown[];
    return Response.json(logs.slice(-20).reverse()); // newest 20
  } catch {
    throw new HttpError(503, "Log server is not running. Start it with: npm run logs");
  }
});
