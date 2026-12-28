// Member 2: up to three photos, resized in the browser and stored as data URLs
import { HttpError, readBody, requireUser, route } from "@/lib/api";
import { ownedGround } from "@/lib/owned";

const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export const PUT = route(async (req, { id }) => {
  const ground = await ownedGround(id, await requireUser(req, ["owner", "admin"]));
  const { photos } = await readBody(req);
  if (!Array.isArray(photos) || photos.length > 3) throw new HttpError(400, "Add at most 3 photos");
  if (!photos.every((p) => typeof p === "string" && p.length <= 400_000 && PHOTO.test(p))) {
    throw new HttpError(400, "Each photo must be a small JPEG image");
  }
  ground.photos = photos;
  await ground.save();
  return Response.json({ count: photos.length });
});
