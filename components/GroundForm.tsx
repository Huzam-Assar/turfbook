"use client";
// Member 2: one form for both adding and editing a ground
import { useState } from "react";
import { api, type Ground } from "@/lib/client";
import { AMENITIES } from "@/lib/constants";

export function GroundForm({ ground, onDone }: { ground: Ground | null; onDone: () => void }) {
  const [form, setForm] = useState({
    name: ground?.name ?? "",
    area: ground?.area ?? "",
    sport: ground?.sport ?? "Futsal",
    pricePerHour: String(ground?.pricePerHour ?? 2000),
    openHour: String(ground?.openHour ?? 9),
    closeHour: String(ground?.closeHour ?? 23),
    description: ground?.description ?? "",
    peakPrice: String(ground?.peakPrice || ""),
    peakFrom: String(ground?.peakFrom ?? 17),
    lat: String(ground?.lat ?? ""),
    lng: String(ground?.lng ?? ""),
  });
  const [amenities, setAmenities] = useState<string[]>(ground?.amenities ?? []);
  const [error, setError] = useState("");

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(ground ? `/grounds/${ground._id}` : "/grounds", ground ? "PUT" : "POST", { ...form, amenities });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={save} className="card grid gap-3 sm:grid-cols-2">
      <h3 className="font-semibold sm:col-span-2">{ground ? `Edit ${ground.name}` : "Add a ground"}</h3>
      <label className="label">Name<input className="input" required value={form.name} onChange={set("name")} /></label>
      <label className="label">Area<input className="input" required value={form.area} onChange={set("area")} /></label>
      <label className="label">Sport
        <select className="input" value={form.sport} onChange={set("sport")}><option>Futsal</option><option>Cricket</option><option>Badminton</option></select>
      </label>
      <label className="label">Price per hour (Rs)<input className="input" type="number" min="100" required value={form.pricePerHour} onChange={set("pricePerHour")} /></label>
      <label className="label">Opening hour (0 to 23)<input className="input" type="number" min="0" max="23" required value={form.openHour} onChange={set("openHour")} /></label>
      <label className="label">Closing hour (1 to 24)<input className="input" type="number" min="1" max="24" required value={form.closeHour} onChange={set("closeHour")} /></label>
      <label className="label">Peak price (Rs, optional)<input className="input" type="number" min="100" value={form.peakPrice} onChange={set("peakPrice")} /></label>
      <label className="label">Peak starts at (hour)<input className="input" type="number" min="0" max="23" value={form.peakFrom} onChange={set("peakFrom")} /></label>
      <label className="label">Latitude (for the map)<input className="input" type="number" step="any" value={form.lat} onChange={set("lat")} /></label>
      <label className="label">Longitude (for the map)<input className="input" type="number" step="any" value={form.lng} onChange={set("lng")} /></label>
      <label className="label sm:col-span-2">Description<textarea className="input" rows={2} value={form.description} onChange={set("description")} /></label>
      <fieldset className="flex flex-wrap gap-3 text-sm sm:col-span-2">
        <legend className="mb-1 font-semibold">Facilities</legend>
        {AMENITIES.map((a) => (
          <label key={a} className="flex items-center gap-1.5">
            <input type="checkbox" checked={amenities.includes(a)} onChange={(e) => setAmenities(e.target.checked ? [...amenities, a] : amenities.filter((x) => x !== a))} />
            {a}
          </label>
        ))}
      </fieldset>
      {error && <p className="error sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn">Save</button>
        <button type="button" className="btn-light" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}
