// Member 3: the player who booked asks for extra players and answers requests
import { HttpError, objectId, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { notify } from "@/lib/notify";
import { slotStart } from "@/lib/rules";
import Booking from "@/models/Booking";

type Joiner = { player: unknown; status: string };

async function ownBooking(id: string, userId: string) {
  const booking = await Booking.findOne({ _id: objectId(id, "booking id"), player: userId });
  if (!booking) throw new HttpError(404, "Booking not found");
  if (!booking.active || booking.status === "Played" || slotStart(booking.date, booking.hour) <= new Date()) {
    throw new HttpError(400, "This match can no longer be changed");
  }
  return booking;
}

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const booking = await ownBooking(id, user.id);
  const body = await readBody(req);

  if (body.playerId !== undefined) {
    // Accept or decline one request
    const answer = text(body.answer, "Answer");
    if (answer !== "Accepted" && answer !== "Declined") throw new HttpError(400, "Answer must be Accepted or Declined");
    const joiner = booking.joiners.find((j: Joiner) => String(j.player) === body.playerId);
    if (!joiner || joiner.status !== "Requested") throw new HttpError(404, "No pending request from this player");
    const accepted = booking.joiners.filter((j: Joiner) => j.status === "Accepted").length;
    if (answer === "Accepted" && accepted >= booking.lookingFor) throw new HttpError(409, "All places are already filled");
    joiner.status = answer;
    await booking.save();
    await notify(joiner.player, `${user.name} ${answer.toLowerCase()} your request to join on ${booking.date}`, "/find-players");
  } else {
    booking.lookingFor = wholeNumber(body.needed, "Players needed", 0, 20);
    booking.lookingNote = typeof body.note === "string" ? body.note.trim().slice(0, 200) : "";
    await booking.save();
  }
  return Response.json({ message: "Saved" });
});
