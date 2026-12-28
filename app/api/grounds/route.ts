// Member 2: list/search grounds and create a ground
import { readBody, requireUser, route } from "@/lib/api";
import { VISIBLE } from "@/lib/booking";
import { groundInput } from "@/lib/ground-input";
import { logActivity } from "@/lib/logger";
import { withRatings } from "@/lib/ratings";
import { notify } from "@/lib/notify";
import Ground from "@/models/Ground";
import User from "@/models/User";

// Stops user input from being treated as a regular expression
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const GET = route(async (req) => {
  const query = new URL(req.url).searchParams;
  let filter: Record<string, unknown> = { ...VISIBLE };
  const mine = query.get("mine") === "1";

  if (mine) {
    filter = { isActive: true }; // includes grounds waiting for approval
    const user = await requireUser(req, ["owner", "admin"]);
    if (user.role === "owner") filter.owner = user.id;
  }
  const q = query.get("q")?.trim();
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: pattern }, { area: pattern }];
  }
  const sport = query.get("sport");
  if (sport) filter.sport = sport;
  const maxPrice = Number(query.get("maxPrice"));
  if (maxPrice > 0) filter.pricePerHour = { $lte: maxPrice };

  const grounds = await withRatings(await Ground.find(filter).sort({ pricePerHour: 1 }));
  const sort = query.get("sort");
  if (sort === "rating") grounds.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  if (sort === "price-high") grounds.reverse();
  // Lists stay small: only the cover photo, and closed hours only for the owner
  return Response.json(grounds.map((g) => {
    const data = g as Record<string, unknown> & { photos?: string[] };
    if (!mine) { delete data.blocked; data.photos = data.photos?.slice(0, 1); }
    return data;
  }));
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  // An owner's new ground waits for the admin; the admin's own is approved at once
  const approval = user.role === "admin" ? "Approved" : "Pending";
  const ground = await Ground.create({ ...groundInput(await readBody(req)), owner: user.id, approval });
  if (approval === "Pending") {
    for (const admin of await User.find({ role: "admin" })) await notify(admin._id, `${ground.name} is waiting for approval`, "/admin");
  }
  await logActivity("ground.create", user.email, ground.name);
  return Response.json(ground, { status: 201 });
});
