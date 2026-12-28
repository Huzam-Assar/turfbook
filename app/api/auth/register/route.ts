// Member 1
import bcrypt from "bcryptjs";
import { HttpError, mustPass, publicUser, readBody, route, signToken, text } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { emailError, nameError, passwordError, phoneError } from "@/lib/validate";
import User from "@/models/User";

export const POST = route(async (req) => {
  const body = await readBody(req);
  const name = text(body.name, "Name", 50);
  const email = text(body.email, "Email").toLowerCase();
  const phone = text(body.phone, "Phone", 11);
  const password = typeof body.password === "string" ? body.password : "";
  mustPass(nameError(name));
  mustPass(emailError(email));
  mustPass(phoneError(phone));
  mustPass(passwordError(password));
  // Nobody can sign up as admin; only the seed script creates one
  const role = body.role === "owner" ? "owner" : "player";

  if (await User.exists({ email })) throw new HttpError(409, "This email is already registered");
  if (await User.exists({ phone })) throw new HttpError(409, "This phone number is already registered");
  const user = await User.create({ name, email, role, phone, passwordHash: await bcrypt.hash(password, 10) });
  await logActivity("register", email, role);

  return Response.json({ token: signToken(String(user._id)), user: publicUser(user) }, { status: 201 });
});
