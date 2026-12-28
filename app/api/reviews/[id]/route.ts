// Member 2: the ground owner replies to a review
import { HttpError, objectId, readBody, requireUser, route, text } from "@/lib/api";
import { notify } from "@/lib/notify";
import { ownedGround } from "@/lib/owned";
import Review from "@/models/Review";

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const review = await Review.findById(objectId(id, "review id"));
  if (!review) throw new HttpError(404, "Review not found");
  const ground = await ownedGround(String(review.ground), user);
  review.reply = text((await readBody(req)).reply, "Reply", 300);
  await review.save();
  await notify(review.player, `${ground.name} replied to your review`, `/grounds/${ground._id}`);
  return Response.json(review);
});
