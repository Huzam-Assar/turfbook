// Member 2: add or remove a favourite ground
import { HttpError, objectId, publicUser, readBody, requireUser, route } from "@/lib/api";
import Ground from "@/models/Ground";
import User from "@/models/User";

// PUT is idempotent: sending the same value twice gives the same result
export const PUT = route(async (req, { id }) => {
  const current = await requireUser(req, ["player"]);
  const { favourite } = await readBody(req);
  if (!(await Ground.exists({ _id: objectId(id, "ground id"), isActive: true }))) throw new HttpError(404, "Ground not found");
  const change = favourite ? { $addToSet: { favourites: id } } : { $pull: { favourites: id } };
  const user = await User.findByIdAndUpdate(current.id, change, { returnDocument: "after" });
  return Response.json({ user: publicUser(user) });
});
