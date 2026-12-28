"use client";
// Member 3: pick a day and a free slot, request the booking, read reviews
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SportArt } from "@/components/SportArt";
import { Stars } from "@/components/Stars";
import { useToast } from "@/components/Toast";
import { api, type Ground, type Review } from "@/lib/client";
import { CANCEL_HOURS, formatHour, today } from "@/lib/rules";

type Slot = { hour: number; available: boolean; booked: boolean; closed: boolean; price: number };
type Quote = { base: number; discount: number; price: number; loyalty: boolean; promo?: string };

const PARTS = [
  { label: "🌅 Morning", from: 0, to: 12 },
  { label: "☀️ Afternoon", from: 12, to: 17 },
  { label: "🌙 Evening", from: 17, to: 24 },
];

// The next 14 days, starting today
function nextDays() {
  const start = new Date(`${today()}T00:00:00Z`).getTime();
  return Array.from({ length: 14 }, (_, i) => new Date(start + i * 86400_000).toISOString().slice(0, 10));
}
const dayName = (d: string, options: Intl.DateTimeFormatOptions) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });

export default function GroundPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const [ground, setGround] = useState<Ground | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [booked, setBooked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waitHour, setWaitHour] = useState<number | null>(null);
  const [weeks, setWeeks] = useState(1);
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [teams, setTeams] = useState<{ _id: string; name: string; captain: { _id: string } }[]>([]);
  const [teamId, setTeamId] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    setDate(today());
    api<Ground>(`/grounds/${id}`).then(setGround).catch((e) => setError(e.message));
    api<Review[]>(`/grounds/${id}/reviews`).then(setReviews).catch(() => {});
  }, [id]);

  const loadSlots = useCallback(() => {
    if (date) api<Slot[]>(`/grounds/${id}/slots?date=${date}`).then(setSlots).catch((e) => setError(e.message));
  }, [id, date]);
  useEffect(loadSlots, [loadSlots]);

  useEffect(() => {
    if (user?.role !== "player") return;
    api<typeof teams>("/teams").then((list) => setTeams(list.filter((t) => t.captain._id === user.id))).catch(() => {});
  }, [user]);

  // The server works out the price (peak hours, promo code, loyalty reward)
  useEffect(() => {
    setQuote(null);
    if (hour === null || user?.role !== "player") return;
    api<Quote>(`/grounds/${id}/quote?hour=${hour}&promo=${encodeURIComponent(applied)}`)
      .then(setQuote)
      .catch((e) => { toast(e.message, "error"); setApplied(""); });
  }, [id, hour, applied, user, toast]);

  async function joinWaitlist() {
    try {
      const data = await api<{ position: number }>("/waitlist", "POST", { groundId: id, date, hour: waitHour });
      toast(`You are number ${data.position} on the waitlist`);
      setWaitHour(null);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function reply(reviewId: string) {
    try {
      await api(`/reviews/${reviewId}`, "PUT", { reply: replies[reviewId] });
      setReviews(await api<Review[]>(`/grounds/${id}/reviews`));
      toast("Reply posted");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function book() {
    setBusy(true);
    try {
      const made = await api<{ skipped: string[] }>("/bookings", "POST", { groundId: id, date, hour, weeks, promo: applied || undefined, teamId: teamId || undefined });
      setBooked(true);
      setHour(null);
      toast(made.skipped.length ? `Booked. Already taken and skipped: ${made.skipped.join(", ")}` : "Booking requested. The owner will confirm it.");
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setBusy(false);
    loadSlots();
  }

  if (!ground) return error ? <p className="error">{error}</p> : <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />;
  const free = slots?.filter((s) => s.available).length ?? 0;

  return (
    <div className="space-y-5">
      <div className="pop overflow-hidden rounded-3xl border bg-white shadow-sm">
        {ground.photos?.length ? (
          <div className="flex gap-1">
            {ground.photos.map((src, i) => <img key={i} src={src} alt={`${ground.name}, photo ${i + 1}`} className="h-56 min-w-0 flex-1 object-cover" />)}
          </div>
        ) : <SportArt sport={ground.sport} className="h-44" />}
        <div className="p-5">
          <h1 className="text-3xl font-extrabold">{ground.name}</h1>
          <p className="text-slate-600">📍 {ground.area} · {ground.sport} · {ground.reviews ? <><Stars value={ground.rating} /> {ground.rating.toFixed(1)} ({ground.reviews})</> : "No reviews yet"}</p>
          <p className="mt-2">{ground.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">{ground.amenities?.map((a) => <span key={a} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">✓ {a}</span>)}</div>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="card space-y-4 lg:col-span-2">
          <h2 className="text-lg font-bold">Choose a day</h2>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {nextDays().map((d) => (
              <button key={d} data-date={d} onClick={() => { setDate(d); setHour(null); setBooked(false); setSlots(null); }} className={`min-w-16 rounded-xl border px-3 py-2 text-center ${date === d ? "border-emerald-600 bg-emerald-600 text-white" : "hover:border-emerald-500"}`}>
                <div className="text-xs">{dayName(d, { weekday: "short" })}</div>
                <div className="text-lg font-bold">{dayName(d, { day: "numeric" })}</div>
                <div className="text-xs">{dayName(d, { month: "short" })}</div>
              </button>
            ))}
          </div>
          {!slots && <p className="text-slate-500">Loading slots...</p>}
          {slots && <p className="text-sm font-semibold text-emerald-700">{free} {free === 1 ? "slot" : "slots"} free</p>}
          {PARTS.map((part) => {
            const list = slots?.filter((s) => s.hour >= part.from && s.hour < part.to) ?? [];
            if (!list.length) return null;
            return (
              <div key={part.label}>
                <h3 className="mb-2 text-sm font-bold text-slate-500">{part.label}</h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {list.map((s) => (
                    <button key={s.hour} disabled={!s.available && !(s.booked && user?.role === "player")} title={s.closed ? "Closed by the owner" : s.booked ? "Booked. Click to join the waitlist" : `Rs ${s.price}`}
                      onClick={() => { setBooked(false); if (s.available) { setHour(s.hour); setWaitHour(null); } else { setWaitHour(s.hour); setHour(null); } }}
                      className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition ${waitHour === s.hour ? "border-amber-500 bg-amber-100 text-amber-900" : !s.available ? "bg-slate-100 text-slate-400 line-through disabled:cursor-not-allowed" : hour === s.hour ? "scale-105 border-emerald-600 bg-emerald-600 text-white shadow" : "border-emerald-200 hover:bg-emerald-50"}`}>
                      {formatHour(s.hour)}
                      {s.available && ground.peakPrice ? <span className="block text-[10px] font-normal">Rs {s.price}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <aside className="card space-y-3 lg:sticky lg:top-20">
          <h2 className="text-lg font-bold">🎟️ Your booking</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Day</dt><dd className="font-semibold">{date && dayName(date, { weekday: "short", day: "numeric", month: "short" })}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Time</dt><dd className="font-semibold">{hour === null ? "Not chosen" : `${formatHour(hour)} to ${formatHour(hour + 1)}`}</dd></div>
            {quote && quote.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>{quote.loyalty ? "Loyalty reward" : `Code ${quote.promo}`}</dt><dd>- Rs {quote.discount}</dd></div>}
            <div className="flex justify-between border-t pt-2 text-base"><dt>Pay at ground</dt><dd className="font-extrabold">Rs {(quote?.price ?? slots?.find((s) => s.hour === hour)?.price ?? ground.pricePerHour).toLocaleString()}</dd></div>
          </dl>
          {waitHour !== null && (
            <div className="rounded-xl border border-amber-400 p-3 text-sm">
              <p className="mb-2">{formatHour(waitHour)} is taken. Join the queue and it is booked for you if it opens.</p>
              <button className="btn w-full" onClick={joinWaitlist}>Join waitlist</button>
            </div>
          )}
          {user?.role === "player" && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input aria-label="Promo code" className="input" placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} />
                <button className="btn-light" onClick={() => setApplied(promo)}>Apply</button>
              </div>
              <label className="label">Repeat
                <select className="input" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
                  <option value="1">Just once</option><option value="2">Weekly, 2 weeks</option><option value="3">Weekly, 3 weeks</option><option value="4">Weekly, 4 weeks</option>
                </select>
              </label>
              {teams.length > 0 && (
                <label className="label">Book for
                  <select className="input" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                    <option value="">Myself</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </label>
              )}
              <p className="text-xs text-slate-500">Free cancellation until {CANCEL_HOURS} hours before the match.</p>
            </div>
          )}
          {!user && <Link className="btn w-full" href="/login">Log in to book</Link>}
          {user && user.role !== "player" && <p className="text-sm text-slate-600">Only player accounts can book.</p>}
          {user?.role === "player" && <button className="btn w-full py-3" disabled={hour === null || busy} onClick={book}>{hour === null ? "Choose a slot" : busy ? "Booking..." : "Request booking"}</button>}
          {booked && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">🎉 Request sent! <Link className="font-bold underline" href="/bookings">See my bookings</Link></p>}
        </aside>
      </div>

      <section className="card">
        <h2 className="mb-2 text-lg font-bold">What players say</h2>
        {!reviews.length && <p className="text-slate-500">No reviews yet. Play here and write the first one.</p>}
        <ul className="divide-y">
          {reviews.map((r) => (
            <li key={r._id} className="py-3">
              <p className="font-semibold">{r.player?.name ?? "Player"} <Stars value={r.rating} /></p>
              <p className="text-sm text-slate-600">{r.comment}</p>
              {r.reply && <p className="mt-1 rounded-lg bg-slate-100 p-2 text-sm"><strong>Owner:</strong> {r.reply}</p>}
              {!r.reply && (user?.role === "owner" || user?.role === "admin") && (
                <div className="mt-2 flex gap-2">
                  <input aria-label="Reply" className="input" maxLength={300} placeholder="Reply as the owner" value={replies[r._id] ?? ""} onChange={(e) => setReplies({ ...replies, [r._id]: e.target.value })} />
                  <button className="btn-light" onClick={() => reply(r._id)}>Reply</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
