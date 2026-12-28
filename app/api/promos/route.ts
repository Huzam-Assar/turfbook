// Member 2: owners create discount codes for their grounds
import { HttpError, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { checkDate } from "@/lib/booking";
import { ownedGround } from "@/lib/owned";
import { today } from "@/lib/rules";
import Ground from "@/models/Ground";
import Promo from "@/models/Promo";

export const GET = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const filter = user.role === "owner" ? { ground: { $in: await Ground.find({ owner: user.id }).distinct("_id") } } : {};
  return Response.json(await Promo.find(filter).populate("ground", "name"));
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const body = await readBody(req);
  const ground = await ownedGround(body.groundId, user);
  const code = text(body.code, "Code", 12).toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/.test(code)) throw new HttpError(400, "Code must be 3 to 12 letters or numbers");
  const percent = wholeNumber(body.percent, "Discount", 5, 50);
  const expires = text(body.expires, "Expiry date", 10);
  checkDate(expires);
  if (expires < today()) throw new HttpError(400, "The expiry date is in the past");
  if (await Promo.exists({ code })) throw new HttpError(409, "This code already exists");
  return Response.json(await Promo.create({ ground: ground._id, code, percent, expires }), { status: 201 });
});
