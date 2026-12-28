// Shared: error handling, input checks and JWT authentication/authorization.
// This does the job that Express middleware does in an Express app.
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connectDB } from "./db";
import User from "@/models/User";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type CurrentUser = {
  id: string; name: string; email: string; role: "player" | "owner" | "admin";
  phone: string; favourites: string[];
};
type Context = { params: Promise<Record<string, string>> };

/** Wraps a route: connects to the database and turns errors into JSON responses. */
export function route(handler: (req: Request, params: Record<string, string>) => Promise<Response>) {
  return async (req: Request, context: Context) => {
    try {
      await connectDB();
      return await handler(req, await context.params);
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
      if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
        return Response.json({ error: error.message }, { status: 400 });
      }
      if ((error as { code?: number }).code === 11000) {
        return Response.json({ error: "Already taken. That record exists." }, { status: 409 });
      }
      console.error(error);
      return Response.json({ error: "Server error" }, { status: 500 });
    }
  };
}

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is missing in .env.local");
  return value;
}

export function signToken(userId: string) {
  return jwt.sign({ sub: userId }, secret(), { expiresIn: "1d" });
}

/** Authentication (who are you?) and authorization (are you allowed?). */
export async function requireUser(req: Request, roles?: CurrentUser["role"][]): Promise<CurrentUser> {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) throw new HttpError(401, "Please log in");

  let userId: string;
  try {
    userId = (jwt.verify(header.slice(7), secret()) as { sub: string }).sub;
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again");
  }

  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, "Account no longer exists");
  if (user.suspended) throw new HttpError(403, "Your account is suspended. Contact the admin");
  if (roles && !roles.includes(user.role)) throw new HttpError(403, "You are not allowed to do this");
  return publicUser(user);
}

/** The fields of a user that are safe to send to the browser. */
export function publicUser(user: {
  _id: unknown; name: string; email: string; role: CurrentUser["role"]; phone?: string; favourites?: unknown[];
}): CurrentUser {
  return {
    id: String(user._id), name: user.name, email: user.email, role: user.role,
    phone: user.phone ?? "", favourites: (user.favourites ?? []).map(String),
  };
}

/** Throws a 400 error if a rule from lib/validate.ts returned a message. */
export function mustPass(message: string) {
  if (message) throw new HttpError(400, message);
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Send a JSON object");
  return body as Record<string, unknown>;
}

export function text(value: unknown, field: string, max = 100): string {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${field} is required`);
  if (value.trim().length > max) throw new HttpError(400, `${field} is too long`);
  return value.trim();
}

export function wholeNumber(value: unknown, field: string, min: number, max: number): number {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${field} must be a whole number from ${min} to ${max}`);
  }
  return n;
}

export function objectId(value: unknown, field = "id"): string {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value)) throw new HttpError(400, `Invalid ${field}`);
  return value;
}
