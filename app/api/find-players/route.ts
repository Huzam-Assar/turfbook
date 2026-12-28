// Member 3: open games that still need players
import { requireUser, route } from "@/lib/api";
import { slotStart, today } from "@/lib/rules";
import Booking from "@/models/Booking";
import "@/models/Ground";
import "@/models/User";

type Joiner = { player: unknown; status: string };

export const GET = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const games = await Booking.find({ active: true, status: { $ne: "Played" }, lookingFor: { $gt: 0 }, date: { $gte: today() } })
    .populate("ground", "name area sport")
    .populate("player", "name phone")
    .sort({ date: 1, hour: 1 });

  return Response.json(games
    .filter((g) => g.player && String(g.player._id) !== user.id && slotStart(g.date, g.hour) > new Date())
    .map((g) => {
      const mine = g.joiners.find((j: Joiner) => String(j.player) === user.id);
      const left = g.lookingFor - g.joiners.filter((j: Joiner) => j.status === "Accepted").length;
      return {
        _id: g._id, date: g.date, hour: g.hour, ground: g.ground, note: g.lookingNote, left,
        host: g.player.name,
        // the host's number is shown only to accepted players
        phone: mine?.status === "Accepted" ? g.player.phone : undefined,
        myStatus: mine?.status ?? null,
      };
    })
    .filter((g) => g.left > 0 || g.myStatus));
});
