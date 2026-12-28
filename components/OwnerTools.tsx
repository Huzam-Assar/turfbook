"use client";
// Member 2: owner tools: check-in, earnings report, closed slots, promo codes and photos
import { useState } from "react";
import { api, type Ground } from "@/lib/client";
import { formatHour, today } from "@/lib/rules";
import { useLoad } from "@/lib/useLoad";
import { useToast } from "./Toast";

// Member 1: booking pass check
function CheckIn({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [code, setCode] = useState("");
  async function check(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api<{ player: string; ground: string }>("/checkin", "POST", { code });
      toast(`${r.player} checked in at ${r.ground}`);
      setCode("");
      onDone();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }
  return (
    <form onSubmit={check} className="card space-y-2">
      <h3 className="font-bold">🎫 Check in a booking pass</h3>
      <div className="flex gap-2">
        <input aria-label="Pass code" className="input font-mono uppercase" maxLength={6} placeholder="6 characters" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn">Check in</button>
      </div>
    </form>
  );
}

type Row = { _id: string | number; bookings: number; revenue: number };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Earnings() {
  const { data } = useLoad<{ byMonth: Row[]; byWeekday: Row[] }>("/reports");
  if (!data) return null;

  function download() {
    const csv = ["Month,Matches,Revenue (Rs)", ...data!.byMonth.map((r) => `${r._id},${r.bookings},${r.revenue}`)].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "turfbook-earnings.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="card space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">📈 Earnings</h3>
        <button className="btn-light" onClick={download}>Download CSV</button>
      </div>
      {data.byMonth.map((r) => <p key={r._id} className="flex justify-between text-sm"><span>{r._id}</span><span>{r.bookings} matches · Rs {r.revenue.toLocaleString()}</span></p>)}
      {!data.byMonth.length && <p className="text-sm text-slate-500">Nothing played yet.</p>}
      <p className="pt-1 text-sm font-semibold">By weekday</p>
      <div className="flex gap-1">
        {DAYS.map((d, i) => (
          <div key={d} className="flex-1 rounded-lg bg-slate-100 p-1 text-center text-xs">
            <div>{d}</div>
            <div className="font-bold">{data.byWeekday.find((r) => r._id === i + 1)?.bookings ?? 0}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

type Promo = { _id: string; code: string; percent: number; expires: string; ground: { name: string } | null };

function Promos({ grounds }: { grounds: Ground[] }) {
  const { data, run } = useLoad<Promo[]>("/promos");
  const [form, setForm] = useState({ groundId: "", code: "", percent: "10", expires: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  return (
    <div className="card space-y-2">
      <h3 className="font-bold">🏷️ Promo codes</h3>
      <form className="grid grid-cols-2 gap-2" onSubmit={(e) => { e.preventDefault(); run(() => api("/promos", "POST", { ...form, groundId: form.groundId || grounds[0]?._id }), "Code created"); }}>
        <select aria-label="Ground for code" className="input" value={form.groundId} onChange={set("groundId")}>{grounds.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}</select>
        <input aria-label="New code" className="input uppercase" placeholder="Code" required value={form.code} onChange={set("code")} />
        <input aria-label="Discount percent" className="input" type="number" min="5" max="50" value={form.percent} onChange={set("percent")} />
        <input aria-label="Expiry date" className="input" type="date" min={today()} required value={form.expires} onChange={set("expires")} />
        <button className="btn col-span-2">Create code</button>
      </form>
      {data?.map((p) => (
        <p key={p._id} className="flex justify-between text-sm">
          <span><strong>{p.code}</strong> {p.percent}% · {p.ground?.name} · until {p.expires}</span>
          <button className="text-red-600" onClick={() => run(() => api(`/promos/${p._id}`, "DELETE"), "Deleted")}>Delete</button>
        </p>
      ))}
    </div>
  );
}

function Blocks({ grounds, onChange }: { grounds: Ground[]; onChange: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ groundId: "", date: "", hour: "9", reason: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const ground = grounds.find((g) => g._id === form.groundId) ?? grounds[0];
  // Only offer the hours this ground is open
  const hours = Array.from({ length: ground.closeHour - ground.openHour }, (_, i) => ground.openHour + i);
  const hour = hours.includes(Number(form.hour)) ? Number(form.hour) : hours[0];

  async function change(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      toast(message);
      onChange();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <div className="card space-y-2">
      <h3 className="font-bold">⛔ Block a slot</h3>
      <form className="grid grid-cols-2 gap-2" onSubmit={(e) => { e.preventDefault(); change(() => api(`/grounds/${ground._id}/blocks`, "POST", { ...form, hour }), "Slot blocked"); }}>
        <select aria-label="Ground to block" className="input col-span-2" value={ground?._id ?? ""} onChange={set("groundId")}>{grounds.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}</select>
        <input aria-label="Block date" className="input" type="date" min={today()} required value={form.date} onChange={set("date")} />
        <select aria-label="Block hour" className="input" value={hour} onChange={set("hour")}>
          {hours.map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}
        </select>
        <input aria-label="Reason" className="input col-span-2" placeholder="Reason (for example: maintenance)" value={form.reason} onChange={set("reason")} />
        <button className="btn col-span-2">Block</button>
      </form>
      {ground?.blocked?.filter((b) => b.date >= today()).map((b) => (
        <p key={b._id} className="flex justify-between text-sm">
          <span>{b.date} · {formatHour(b.hour)} {b.reason}</span>
          <button className="text-emerald-700" onClick={() => change(() => api(`/grounds/${ground._id}/blocks?block=${b._id}`, "DELETE"), "Slot reopened")}>Reopen</button>
        </p>
      ))}
    </div>
  );
}

// Shrinks a picture in the browser so it stays small in the database
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 900 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.75);
}

export function Photos({ ground, onChange }: { ground: Ground; onChange: () => void }) {
  const toast = useToast();
  async function save(photos: () => Promise<string[]>) {
    try {
      await api(`/grounds/${ground._id}/photos`, "PUT", { photos: await photos() });
      toast("Photos saved");
      onChange();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }
  const current = ground.photos ?? [];
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {current.map((src, i) => (
        <button key={i} title="Remove this photo" className="relative" onClick={() => save(async () => current.filter((_, n) => n !== i))}>
          <img src={src} alt={`Photo ${i + 1}`} className="size-12 rounded-lg object-cover" />
          <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1 text-[10px] text-white">✕</span>
        </button>
      ))}
      {current.length < 3 && (
        <label className="btn-light cursor-pointer">📷 Add photo
          <input type="file" accept="image/*" className="sr-only" aria-label={`Add photo to ${ground.name}`} onChange={(e) => { const file = e.target.files?.[0]; if (file) save(async () => [...current, await shrink(file)]); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}

export function OwnerTools({ grounds, onChange, version }: { grounds: Ground[]; onChange: () => void; version: number }) {
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <CheckIn onDone={onChange} />
      <Earnings key={version} />
      {grounds.length > 0 && <Blocks grounds={grounds} onChange={onChange} />}
      {grounds.length > 0 && <Promos grounds={grounds} />}
    </div>
  );
}
