// Member 1: read and update your own profile
import bcrypt from "bcryptjs";
import { HttpError, mustPass, publicUser, readBody, requireUser, route, text } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { nameError, passwordError, phoneError } from "@/lib/validate";
import User from "@/models/User";

export const GET = route(async (req) => Response.json({ user: await requireUser(req) }));

export const PUT = route(async (req) => {
  const current = await requireUser(req);
  const body = await readBody(req);
  const user = await User.findById(current.id).select("+passwordHash");

  if (body.newPassword !== undefined) {
    const old = text(body.currentPassword, "Current password", 72);
    if (!(await bcrypt.compare(old, user.passwordHash))) throw new HttpError(400, "Current password is wrong");
    const next = typeof body.newPassword === "string" ? body.newPassword : "";
    mustPass(passwordError(next));
    user.passwordHash = await bcrypt.hash(next, 10);
    await logActivity("password.change", user.email);
  } else {
    const name = text(body.name, "Name", 50);
    const phone = text(body.phone, "Phone", 11);
    mustPass(nameError(name));
    mustPass(phoneError(phone));
    if (await User.exists({ phone, _id: { $ne: user._id } })) throw new HttpError(409, "This phone number is already registered");
    user.set({ name, phone });
    await logActivity("profile.update", user.email);
  }
  await user.save();
  return Response.json({ user: publicUser(user) });
});
