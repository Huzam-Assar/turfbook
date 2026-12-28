// Member 2: loads a ground only if this owner (or the admin) may change it
import { HttpError, objectId, type CurrentUser } from "./api";
import Ground from "@/models/Ground";

export async function ownedGround(id: unknown, user: CurrentUser) {
  const ground = await Ground.findOne({ _id: objectId(id, "ground id"), isActive: true });
  if (!ground) throw new HttpError(404, "Ground not found");
  if (user.role !== "admin" && String(ground.owner) !== user.id) throw new HttpError(403, "This is not your ground");
  return ground;
}
