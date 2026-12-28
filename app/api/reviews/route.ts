// Member 3: a player reviews a booking they actually played
import { HttpError, objectId, readBody, requireUser, route, wholeNumber } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import Booking from "@/models/Booking";
import Review from "@/models/Review";

export const POST = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const body = await readBody(req);
  const rating = wholeNumber(body.rating, "Rating", 1, 5);
  const booking = await Booking.findOne({ _id: objectId(body.bookingId, "booking id"), player: user.id });
  if (!booking) throw new HttpError(404, "Booking not found");
  if (booking.status !== "Played") throw new HttpError(400, "You can review only after playing");
  if (await Review.exists({ booking: booking._id })) throw new HttpError(409, "You already reviewed this booking");

  const comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 300) : "";
  const review = await Review.create({ ground: booking.ground, player: user.id, booking: booking._id, rating, comment });
  await logActivity("review.create", user.email, `${rating} stars`);
  return Response.json(review, { status: 201 });
});
