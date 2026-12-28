// Member 3: ask to join someone's game
import { HttpError, objectId, requireUser, route } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/notify";
import { slotStart } from "@/lib/rules";
import Booking from "@/models/Booking";

type Joiner = { player: unknown; status: string };

export const POST = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const game = await Booking.findOne({ _id: objectId(id, "game id"), active: true, lookingFor: { $gt: 0 } });
  if (!game || game.status === "Played" || slotStart(game.date, game.hour) <= new Date()) throw new HttpError(404, "This game is not open");
  if (String(game.player) === user.id) throw new HttpError(400, "This is your own game");
  if (game.joiners.filter((j: Joiner) => j.status === "Accepted").length >= game.lookingFor) throw new HttpError(409, "This game is full");

  // The condition inside the update stops the same player being added twice
  const done = await Booking.updateOne(
    { _id: game._id, "joiners.player": { $ne: user.id } },
    { $push: { joiners: { player: user.id } } },
  );
  if (!done.modifiedCount) throw new HttpError(409, "You have already asked to join");
  await notify(game.player, `${user.name} wants to join your match on ${game.date}`, "/bookings");
  await logActivity("game.join", user.email, game.date);
  return Response.json({ message: "Request sent" }, { status: 201 });
});
