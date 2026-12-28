// Member 3: rules shared by a normal booking, a weekly repeat and the waitlist
import { randomBytes } from "node:crypto";
import { HttpError } from "./api";
import { notify } from "./notify";
import { formatHour, LOYALTY_EVERY, LOYALTY_PERCENT, priceFor, slotStart } from "./rules";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";
import Promo from "@/models/Promo";
import User from "@/models/User";
import Waitlist from "@/models/Waitlist";

// Grounds waiting for approval cannot be seen or booked (old records count as approved)
export const VISIBLE = { isActive: true, approval: { $nin: ["Pending", "Rejected"] } };

export function checkDate(date: string) {
  // The second check rejects impossible dates such as 2027-02-31
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) ||
      new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) {
    throw new HttpError(400, "Enter a valid date");
  }
}

export function checkSlot(date: string, hour: number, maxDays = 30) {
  checkDate(date);
  const start = slotStart(date, hour);
  if (start <= new Date()) throw new HttpError(400, "You cannot book a time in the past");
  if (start.getTime() - Date.now() > maxDays * 86400_000) throw new HttpError(400, `Book at most ${maxDays} days ahead`);
}

export async function findOpenGround(id: string, hour: number) {
  const ground = await Ground.findOne({ _id: id, ...VISIBLE });
  if (!ground) throw new HttpError(404, "Ground not found");
  if (hour < ground.openHour || hour >= ground.closeHour) throw new HttpError(400, "The ground is closed at that time");
  return ground;
}

export const isBlocked = (ground: { blocked?: { date: string; hour: number }[] }, date: string, hour: number) =>
  !!ground.blocked?.some((b) => b.date === date && b.hour === hour);

/** Works out what the player pays. A promo and the loyalty reward do not add up: the bigger one is used. */
export async function quote(ground: { _id: unknown; pricePerHour: number; peakPrice?: number; peakFrom?: number }, hour: number, userId: string, code?: string) {
  const base = priceFor(ground, hour);
  let promo: { code: string; percent: number } | null = null;
  if (code?.trim()) {
    promo = await Promo.findOne({ code: code.trim().toUpperCase(), ground: ground._id });
    const today = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
    if (!promo || (promo as unknown as { expires: string }).expires < today) throw new HttpError(400, "This promo code is not valid");
  }
  const played = await Booking.countDocuments({ player: userId, status: "Played" });
  const used = await Booking.countDocuments({ player: userId, loyalty: true, active: true });
  const reward = Math.floor(played / LOYALTY_EVERY) > used ? LOYALTY_PERCENT : 0;

  const loyalty = reward > (promo?.percent ?? 0);
  const percent = loyalty ? reward : (promo?.percent ?? 0);
  const discount = Math.round((base * percent) / 100);
  return { base, discount, price: base - discount, loyalty, promo: loyalty ? undefined : promo?.code };
}

export async function createBooking(input: {
  groundId: string; userId: string; date: string; hour: number;
  code?: string; teamName?: string; seriesId?: string; maxDays?: number;
}) {
  const { groundId, userId, date, hour } = input;
  checkSlot(date, hour, input.maxDays);
  const ground = await findOpenGround(groundId, hour);
  if (isBlocked(ground, date, hour)) throw new HttpError(409, "The owner has closed this slot");
  const cost = await quote(ground, hour, userId, input.code);
  try {
    const booking = await Booking.create({
      ground: groundId, player: userId, date, hour,
      price: cost.price, discount: cost.discount, loyalty: cost.loyalty, promo: cost.promo,
      teamName: input.teamName, seriesId: input.seriesId,
      code: randomBytes(3).toString("hex").toUpperCase(),
    });
    await notify(ground.owner, `New request for ${ground.name} on ${date} at ${formatHour(hour)}`, "/owner");
    return booking;
  } catch (error) {
    // 11000 = the unique index refused a second booking for the same slot
    if ((error as { code?: number }).code === 11000) throw new HttpError(409, "That slot has just been booked");
    throw error;
  }
}

/** A slot became free: book it for the first player in the queue. */
export async function promoteWaitlist(groundId: unknown, date: string, hour: number) {
  if (slotStart(date, hour) <= new Date()) return;
  const queue = await Waitlist.find({ ground: groundId, date, hour }).sort({ createdAt: 1, _id: 1 });
  for (const entry of queue) {
    await entry.deleteOne();
    if (!(await User.exists({ _id: entry.player, suspended: { $ne: true } }))) continue;
    try {
      await createBooking({ groundId: String(groundId), userId: String(entry.player), date, hour, maxDays: 60 });
      await notify(entry.player, `A slot opened! You are booked for ${date} at ${formatHour(hour)}. Waiting for the owner to confirm.`, "/bookings");
      return;
    } catch (error) {
      console.error(error);
    }
  }
}
