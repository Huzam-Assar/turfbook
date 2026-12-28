"use client";
// Member 3: a player's own dashboard
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { BookingTable } from "@/components/BookingTable";
import { Waitlist } from "@/components/Waitlist";
import { api, type Booking } from "@/lib/client";
import { formatHour, LOYALTY_EVERY, LOYALTY_PERCENT, slotStart } from "@/lib/rules";

export default function MyBookings() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (user) api<Booking[]>("/bookings").then(setBookings).catch((e) => setError(e.message));
  }, [user]);
  useEffect(load, [load]);

  if (loading) return <p>Loading...</p>;
  if (user?.role !== "player") return <p>Please <Link className="underline" href="/login">log in</Link> as a player.</p>;

  const list = bookings ?? [];
  const upcoming = list
    .filter((b) => (b.status === "Requested" || b.status === "Confirmed") && slotStart(b.date, b.hour) > new Date())
    .sort((a, b) => +slotStart(a.date, a.hour) - +slotStart(b.date, b.hour));
  const played = list.filter((b) => b.status === "Played");
  const next = upcoming[0];
  const hoursLeft = next ? Math.ceil((+slotStart(next.date, next.hour) - Date.now()) / 3600_000) : 0;

  return (
    <div className="space-y-5">
      <div className="pop rounded-3xl bg-linear-to-br from-emerald-600 to-emerald-950 p-6 text-white">
        <p className="text-lime-300">Hi {user.name.split(" ")[0]} 👋</p>
        {next ? (
          <>
            <h1 className="text-2xl font-extrabold">Next match: {next.ground?.name}</h1>
            <p>{next.date} at {formatHour(next.hour)} · in {hoursLeft < 24 ? `${hoursLeft} hours` : `${Math.round(hoursLeft / 24)} days`} · {next.status}</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold">No match planned</h1>
            <Link href="/" className="btn mt-2 bg-lime-300 text-emerald-950 hover:bg-lime-200">Find a ground</Link>
          </>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["📅", upcoming.length, "Upcoming"], ["🏆", played.length, "Matches played"], ["💵", `Rs ${played.reduce((sum, b) => sum + b.price, 0).toLocaleString()}`, "Spent playing"]].map(([icon, value, label]) => (
          <div key={label} className="card p-4 text-center"><div className="text-2xl">{icon}</div><div className="text-xl font-extrabold">{value}</div><div className="text-xs text-slate-500">{label}</div></div>
        ))}
      </div>
      <div className="card p-4">
        <p className="font-bold">🎁 Loyalty reward</p>
        <p className="text-sm text-slate-600">Play {LOYALTY_EVERY} matches and get {LOYALTY_PERCENT}% off a booking. {LOYALTY_EVERY - (played.length % LOYALTY_EVERY)} to go for the next one.</p>
        <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-lime-500" style={{ width: `${((played.length % LOYALTY_EVERY) / LOYALTY_EVERY) * 100}%` }} /></div>
      </div>
      <Waitlist />
      {error && <p className="error">{error}</p>}
      {bookings && <BookingTable bookings={bookings} role="player" onChange={load} />}
    </div>
  );
}
