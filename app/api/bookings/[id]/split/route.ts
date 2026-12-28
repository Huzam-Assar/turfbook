// Member 3: divide the price between the players and tick who has paid
import { HttpError, objectId, readBody, requireUser, route, wholeNumber } from "@/lib/api";
import Booking from "@/models/Booking";

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const booking = await Booking.findOne({ _id: objectId(id, "booking id"), player: user.id });
  if (!booking) throw new HttpError(404, "Booking not found");
  if (!booking.active) throw new HttpError(400, "This booking was cancelled");
  const body = await readBody(req);

  if (body.names !== undefined) {
    const names = Array.isArray(body.names)
      ? body.names.filter((n): n is string => typeof n === "string" && !!n.trim()).map((n) => n.trim().slice(0, 40))
      : [];
    if (names.length < 2 || names.length > 22) throw new HttpError(400, "Enter between 2 and 22 names");
    // Whole rupees: the first few players pay one rupee more so the total is exact
    const base = Math.floor(booking.price / names.length);
    const extra = booking.price - base * names.length;
    booking.shares = names.map((name, i) => ({ name, amount: base + (i < extra ? 1 : 0), paid: false }));
  } else {
    const share = booking.shares[wholeNumber(body.index, "Player", 0, 21)];
    if (!share) throw new HttpError(404, "Player not found");
    share.paid = body.paid === true;
  }
  await booking.save();
  return Response.json(booking.shares);
});
