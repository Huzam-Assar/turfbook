// Member 1: the admin suspends or restores a user
import { HttpError, objectId, readBody, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import User from "@/models/User";

export const PUT = route(async (req, { id }) => {
  const admin = await requireUser(req, ["admin"]);
  const user = await User.findById(objectId(id, "user id"));
  if (!user) throw new HttpError(404, "User not found");
  if (user.role === "admin") throw new HttpError(400, "An admin cannot be suspended");
  const { suspended } = await readBody(req);
  if (typeof suspended !== "boolean") throw new HttpError(400, "suspended must be true or false");
  user.suspended = suspended;
  await user.save();
  await logActivity(suspended ? "user.suspend" : "user.restore", admin.email, user.email);
  return Response.json({ message: "Saved" });
});
