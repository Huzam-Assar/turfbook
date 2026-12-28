// Member 2: read, update and delete one ground
import { HttpError, objectId, readBody, requireUser, route, type CurrentUser } from "@/lib/api";
import { groundInput } from "@/lib/ground-input";
import { logActivity } from "@/lib/logger";
import { withRatings } from "@/lib/ratings";
import { today } from "@/lib/rules";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";

async function findGround(id: string) {
  const ground = await Ground.findOne({ _id: objectId(id, "ground id"), isActive: true });
  if (!ground) throw new HttpError(404, "Ground not found");
  return ground;
}

// An owner may only change their own grounds
function checkOwner(ground: { owner: unknown }, user: CurrentUser) {
  if (user.role !== "admin" && String(ground.owner) !== user.id) {
    throw new HttpError(403, "This is not your ground");
  }
}

export const GET = route(async (req, { id }) => {
  const ground = await findGround(id);
  if (ground.approval === "Pending" || ground.approval === "Rejected") {
    // Only the owner and the admin may look before approval
    const user = await requireUser(req, ["owner", "admin"]);
    checkOwner(ground, user);
  }
  return Response.json((await withRatings([ground]))[0]);
});

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const ground = await findGround(id);
  checkOwner(ground, user);
  ground.set(groundInput(await readBody(req)));
  await ground.save();
  await logActivity("ground.update", user.email, ground.name);
  return Response.json(ground);
});

export const DELETE = route(async (req, { id }) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const ground = await findGround(id);
  checkOwner(ground, user);
  const upcoming = await Booking.exists({
    ground: ground._id,
    status: { $in: ["Requested", "Confirmed"] },
    date: { $gte: today() },
  });
  if (upcoming) throw new HttpError(409, "Cancel the upcoming bookings for this ground first");
  ground.isActive = false;
  await ground.save();
  await logActivity("ground.delete", user.email, ground.name);
  return Response.json({ message: "Ground removed" });
});
