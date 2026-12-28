// Member 1
import bcrypt from "bcryptjs";
import { HttpError, publicUser, readBody, route, signToken, text } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { clearFails, minutesLocked, recordFail } from "@/lib/throttle";
import User from "@/models/User";

export const POST = route(async (req) => {
  const body = await readBody(req);
  const email = text(body.email, "Email").toLowerCase();
  const password = text(body.password, "Password", 72);

  const locked = minutesLocked(email);
  if (locked) throw new HttpError(429, `Too many wrong tries. Try again in ${locked} minutes`);

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const left = recordFail(email);
    await logActivity("login.failed", email);
    // Same message for a wrong email and a wrong password, so nobody can find out who has an account
    throw new HttpError(401, left ? `Wrong email or password. ${left} tries left` : "Wrong email or password. Locked for 15 minutes");
  }
  if (user.suspended) throw new HttpError(403, "Your account is suspended. Contact the admin");
  clearFails(email);
  await logActivity("login", email);

  return Response.json({ token: signToken(String(user._id)), user: publicUser(user) });
});
