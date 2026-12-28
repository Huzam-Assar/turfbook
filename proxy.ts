// Shared: CORS for the REST API (Next.js calls this file "proxy"; older versions: "middleware")
import { NextResponse, type NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  // Only this other website may call the API from a browser
  const allowed = process.env.CORS_ORIGIN ?? "http://localhost:5173";
  const headers: Record<string, string> = { Vary: "Origin" };
  if (req.headers.get("origin") === allowed) {
    headers["Access-Control-Allow-Origin"] = allowed;
    headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
  }

  // The browser's "preflight" request is answered here
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers });

  const res = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) res.headers.set(key, value);
  return res;
}

export const config = { matcher: "/api/:path*" };
