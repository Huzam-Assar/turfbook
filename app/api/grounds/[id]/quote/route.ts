// Member 2: the price the player would pay, worked out on the server
import { objectId, requireUser, route, wholeNumber } from "@/lib/api";
import { findOpenGround, quote } from "@/lib/booking";

export const GET = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const query = new URL(req.url).searchParams;
  const hour = wholeNumber(query.get("hour"), "Hour", 0, 23);
  const ground = await findOpenGround(objectId(id, "ground id"), hour);
  return Response.json(await quote(ground, hour, user.id, query.get("promo") ?? undefined));
});
