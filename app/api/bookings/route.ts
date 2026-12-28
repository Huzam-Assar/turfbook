// Member 3: list bookings (depends on role) and request a new booking (once or every week)
import { randomBytes } from "node:crypto";
import { HttpError, objectId, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { createBooking } from "@/lib/booking";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/notify";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";
import Review from "@/models/Review";
import Team from "@/models/Team";
import "@/models/User"; // needed for populate("player")

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const filter: Record<string, unknown> = {};

  // Each role sees only what it should
  if (user.role === "player") filter.player = user.id;
  if (user.role === "owner") filter.ground = { $in: await Ground.find({ owner: user.id }).distinct("_id") };

  const status = new URL(req.url).searchParams.get("status");
  if (status) filter.status = status;

  const bookings = await Booking.find(filter)
    .populate("ground", "name area sport")
    .populate("player", "name email phone")
    .populate("joiners.player", "name phone")
    .sort({ date: -1, hour: -1 });
  // Tell the page which bookings already have a review
  const reviewed = new Set(
    (await Review.find({ booking: { $in: bookings.map((b) => b._id) } }).distinct("booking")).map(String),
  );
  return Response.json(bookings.map((b) => {
    const data = { ...b.toObject(), reviewed: reviewed.has(String(b._id)) };
    if (user.role !== "player") {
      // Private to the player: the pass code, the cost split and who wants to join
      delete data.code;
      delete data.shares;
      delete data.joiners;
    } else {
      // A phone number is shared only after the request is accepted
      data.joiners = data.joiners.map((j: { status: string; player: { _id: unknown; name: string; phone?: string } | null }) => ({
        ...j,
        player: j.player && { _id: j.player._id, name: j.player.name, phone: j.status === "Accepted" ? j.player.phone : undefined },
      }));
    }
    return data;
  }));
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const body = await readBody(req);
  const groundId = objectId(body.groundId, "ground id");
  const date = text(body.date, "Date", 10);
  const hour = wholeNumber(body.hour, "Hour", 0, 23);
  const weeks = body.weeks === undefined ? 1 : wholeNumber(body.weeks, "Weeks", 1, 4);
  const code = typeof body.promo === "string" ? body.promo : undefined;

  let team = null;
  if (body.teamId) {
    team = await Team.findOne({ _id: objectId(body.teamId, "team id"), captain: user.id });
    if (!team) throw new HttpError(404, "Team not found");
  }
  const common = { groundId, userId: user.id, hour, code, teamName: team?.name };

  // The first week must succeed; later weeks are skipped if already taken
  const seriesId = weeks > 1 ? randomBytes(4).toString("hex") : undefined;
  const booking = await createBooking({ ...common, date, seriesId });
  const skipped: string[] = [];
  for (let week = 1; week < weeks; week++) {
    const next = new Date(Date.parse(`${date}T00:00:00Z`) + week * 7 * 86400_000).toISOString().slice(0, 10);
    try {
      await createBooking({ ...common, date: next, seriesId, maxDays: 52 });
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      skipped.push(next);
    }
  }
  for (const member of team?.members ?? []) await notify(member, `${team!.name} has a match on ${date}`, "/teams");
  await logActivity("booking.create", user.email, `${date} ${hour}:00${weeks > 1 ? ` x${weeks}` : ""}`);
  return Response.json({ ...booking.toObject(), skipped }, { status: 201 });
});
