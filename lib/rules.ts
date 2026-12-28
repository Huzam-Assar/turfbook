// Member 3: booking business rules (used by both the server and the pages)
export type Status = "Requested" | "Confirmed" | "Played" | "Cancelled";
export type Role = "player" | "owner" | "admin";

// Which status may follow which
export const TRANSITIONS: Record<Status, Status[]> = {
  Requested: ["Confirmed", "Cancelled"],
  Confirmed: ["Played", "Cancelled"],
  Played: [],
  Cancelled: [],
};

/** Start of a slot in Pakistan time (UTC+5). */
export function slotStart(date: string, hour: number): Date {
  return new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+05:00`);
}

/** Returns why a change is not allowed, or null if it is allowed. */
export function transitionError(
  from: Status,
  to: Status,
  role: Role,
  date: string,
  hour: number,
  now = new Date(),
): string | null {
  if (!TRANSITIONS[from]?.includes(to)) return `A ${from} booking cannot become ${to}`;
  if (role === "player" && to !== "Cancelled") return "Players can only cancel bookings";
  const started = slotStart(date, hour) <= now;
  if (role === "player" && started) return "This slot has already started";
  if (to === "Confirmed" && started) return "Cannot confirm a slot that has already started";
  if (to === "Played" && !started) return "Cannot mark as Played before the slot starts";
  return null;
}

export function formatHour(hour: number): string {
  const h = hour % 24;
  return `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? "AM" : "PM"}`;
}

/** Today's date in Pakistan as YYYY-MM-DD. */
export function today(): string {
  return new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
}

export const CANCEL_HOURS = 6; // cancelling later than this counts against the player
export const LOYALTY_EVERY = 5; // one discount for every 5 matches played
export const LOYALTY_PERCENT = 20;

/** Peak price from peakFrom onwards, normal price before it. */
export function priceFor(ground: { pricePerHour: number; peakPrice?: number; peakFrom?: number }, hour: number): number {
  return ground.peakPrice && hour >= (ground.peakFrom ?? 17) ? ground.peakPrice : ground.pricePerHour;
}

export function isLateCancel(date: string, hour: number, now = new Date()): boolean {
  return slotStart(date, hour).getTime() - now.getTime() < CANCEL_HOURS * 3600_000;
}
