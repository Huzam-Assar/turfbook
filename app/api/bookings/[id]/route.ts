// Member 3: read one booking, change its status, delete it
import { HttpError, objectId, readBody, requireUser, route, text, type CurrentUser } from "@/lib/api";
import { promoteWaitlist } from "@/lib/booking";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/notify";
import { isLateCancel, transitionError, type Status } from "@/lib/rules";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";
import Review from "@/models/Review";
import User from "@/models/User";

// Loads a booking only if this user is allowed to see it
async function findBooking(id: string, user: CurrentUser) {
  const booking = await Booking.findById(objectId(id, "booking id"));
  if (!booking) throw new HttpError(404, "Booking not found");
  const allowed =
    user.role === "admin" ||
    (user.role === "player" && String(booking.player) === user.id) ||
    (user.role === "owner" && (await Ground.exists({ _id: booking.ground, owner: user.id })));
  if (!allowed) throw new HttpError(403, "This is not your booking");
  return booking;
}

export const GET = route(async (req, { id }) => {
  const user = await requireUser(req);
  const booking = await findBooking(id, user);
  await booking.populate([
    { path: "ground", select: "name area sport" },
    { path: "player", select: "name email phone" },
  ]);
  const data = booking.toObject();
  if (user.role !== "player") delete data.code;
  return Response.json(data);
});

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req);
  const booking = await findBooking(id, user);
  const status = text((await readBody(req)).status, "Status") as Status;

  const problem = transitionError(booking.status, status, user.role, booking.date, booking.hour);
  if (problem) throw new HttpError(400, problem);

  // Cancelling close to the start counts against the player
  const late = status === "Cancelled" && user.role === "player" && isLateCancel(booking.date, booking.hour);

  // Update only if nobody else changed the status in the meantime
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, status: booking.status },
    { status, active: status !== "Cancelled", lateCancel: late },
    { returnDocument: "after" },
  );
  if (!updated) throw new HttpError(409, "This booking was just changed. Refresh the page");
  await logActivity("booking.status", user.email, `${booking.status} -> ${status}`);

  const ground = await Ground.findById(booking.ground);
  const what = `${ground?.name} on ${booking.date}`;
  if (user.role === "player") await notify(ground?.owner, `${user.name} cancelled ${what}`, "/owner");
  else await notify(booking.player, `Your booking for ${what} is now ${status}`, "/bookings");
  if (late) await User.updateOne({ _id: user.id }, { $inc: { lateCancels: 1 } });
  if (status === "Cancelled") {
    for (const j of booking.joiners) if (j.status === "Accepted") await notify(j.player, `The game at ${what} was cancelled`, "/find-players");
    await promoteWaitlist(booking.ground, booking.date, booking.hour);
  }

  const data = updated.toObject();
  if (user.role !== "player") delete data.code;
  return Response.json({ ...data, late });
});

export const DELETE = route(async (req, { id }) => {
  const user = await requireUser(req, ["player", "admin"]);
  const booking = await findBooking(id, user);
  if (user.role === "player" && booking.status !== "Cancelled") {
    throw new HttpError(400, "Cancel the booking before deleting it");
  }
  await Review.deleteMany({ booking: booking._id });
  await booking.deleteOne();
  await logActivity("booking.delete", user.email, id);
  return Response.json({ message: "Booking deleted" });
});
