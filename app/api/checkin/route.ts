// Member 1: the owner types the pass code and the booking becomes Played
import { HttpError, readBody, requireUser, route, text } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/notify";
import { transitionError } from "@/lib/rules";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";
import "@/models/User";

export const POST = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const code = text((await readBody(req)).code, "Code", 10).toUpperCase();
  const scope = user.role === "owner" ? { ground: { $in: await Ground.find({ owner: user.id }).distinct("_id") } } : {};
  const booking = await Booking.findOne({ ...scope, code }).populate("player", "name").populate("ground", "name");
  if (!booking) throw new HttpError(404, "No booking on your grounds has this code");

  const problem = transitionError(booking.status, "Played", user.role, booking.date, booking.hour);
  if (problem) throw new HttpError(400, problem);
  const done = await Booking.updateOne({ _id: booking._id, status: "Confirmed" }, { status: "Played" });
  if (!done.modifiedCount) throw new HttpError(409, "This pass was already used");
  await notify(booking.player?._id, `Checked in at ${booking.ground?.name}. Enjoy your match!`, "/bookings");
  await logActivity("checkin", user.email, code);
  return Response.json({ player: booking.player?.name, ground: booking.ground?.name, date: booking.date, hour: booking.hour });
});
