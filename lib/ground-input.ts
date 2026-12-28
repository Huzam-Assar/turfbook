// Member 2: validation used when a ground is created or edited
import { HttpError, text, wholeNumber } from "./api";
import { AMENITIES, SPORTS } from "./constants";

export function groundInput(body: Record<string, unknown>) {
  const sport = text(body.sport, "Sport");
  if (!SPORTS.includes(sport)) throw new HttpError(400, `Sport must be one of: ${SPORTS.join(", ")}`);
  const openHour = wholeNumber(body.openHour, "Opening hour", 0, 23);
  const closeHour = wholeNumber(body.closeHour, "Closing hour", 1, 24);
  if (closeHour <= openHour) throw new HttpError(400, "Closing hour must be after opening hour");

  const peakPrice = body.peakPrice ? wholeNumber(body.peakPrice, "Peak price", 100, 100000) : 0;
  const peakFrom = body.peakFrom === undefined || body.peakFrom === "" ? 17 : wholeNumber(body.peakFrom, "Peak start hour", 0, 23);
  const coordinate = (value: unknown, limit: number, field: string) => {
    if (value === undefined || value === null || value === "") return undefined;
    const n = Number(value);
    if (!Number.isFinite(n) || Math.abs(n) > limit) throw new HttpError(400, `${field} is not valid`);
    return n;
  };

  return {
    peakPrice,
    peakFrom,
    lat: coordinate(body.lat, 90, "Latitude"),
    lng: coordinate(body.lng, 180, "Longitude"),
    name: text(body.name, "Name", 80),
    area: text(body.area, "Area", 80),
    sport,
    pricePerHour: wholeNumber(body.pricePerHour, "Price per hour", 100, 100000),
    openHour,
    closeHour,
    amenities: Array.isArray(body.amenities) ? AMENITIES.filter((a) => (body.amenities as unknown[]).includes(a)) : [],
    description: typeof body.description === "string" ? body.description.trim().slice(0, 500) : "",
  };
}
