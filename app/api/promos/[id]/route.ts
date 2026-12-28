// Member 2: delete a discount code
import { HttpError, objectId, requireUser, route } from "@/lib/api";
import { ownedGround } from "@/lib/owned";
import Promo from "@/models/Promo";

export const DELETE = route(async (req, { id }) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const promo = await Promo.findById(objectId(id, "promo id"));
  if (!promo) throw new HttpError(404, "Code not found");
  await ownedGround(String(promo.ground), user);
  await promo.deleteOne();
  return Response.json({ message: "Deleted" });
});
