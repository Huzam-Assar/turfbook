"use client";
// Owner panel: grounds (Member 2), booking requests (Member 3), statistics (Member 1)
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { BookingTable } from "@/components/BookingTable";
import { GroundForm } from "@/components/GroundForm";
import { Modal } from "@/components/Modal";
import { OwnerTools, Photos } from "@/components/OwnerTools";
import { SportArt } from "@/components/SportArt";
import { Stats } from "@/components/Stats";
import { api, type Booking, type Ground } from "@/lib/client";

export default function OwnerPanel() {
  const { user, loading } = useAuth();
  const [grounds, setGrounds] = useState<Ground[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [editing, setEditing] = useState<Ground | "new" | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<Ground | null>(null);
  const [version, setVersion] = useState(0); // bump to reload statistics

  const load = useCallback(() => {
    if (user?.role !== "owner") return;
    api<Ground[]>("/grounds?mine=1").then(setGrounds).catch((e) => setError(e.message));
    api<Booking[]>("/bookings").then(setBookings).catch((e) => setError(e.message));
    setVersion((v) => v + 1);
  }, [user]);
  useEffect(load, [load]);

  async function remove(ground: Ground) {
    setRemoving(null);
    setError("");
    try {
      await api(`/grounds/${ground._id}`, "DELETE");
    } catch (e) {
      setError((e as Error).message);
    }
    load();
  }

  if (loading) return <p>Loading...</p>;
  if (user?.role !== "owner") return <p>Please <Link className="underline" href="/login">log in</Link> as a ground owner.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Owner panel</h1>
        <p className="text-slate-600">Your grounds, requests and earnings in one place.</p>
      </div>
      <Stats refresh={version} />
      {error && <p className="error">{error}</p>}
      <OwnerTools grounds={grounds} onChange={load} version={version} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">My grounds</h2>
          <button className="btn" onClick={() => setEditing("new")}>Add ground</button>
        </div>
        {editing && (
          <GroundForm
            key={editing === "new" ? "new" : editing._id}
            ground={editing === "new" ? null : editing}
            onDone={() => { setEditing(null); load(); }}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {grounds.map((g) => (
            <div key={g._id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              <SportArt sport={g.sport} className="h-20" />
              <div className="space-y-2 p-4">
              <h3 className="font-bold">{g.name}</h3>
              {g.approval && g.approval !== "Approved" && <p className="text-xs font-bold text-amber-600">{g.approval === "Pending" ? "Waiting for admin approval" : "Rejected by admin"}</p>}
              <Photos ground={g} onChange={load} />
              <p className="text-sm text-slate-600">{g.sport} · Rs {g.pricePerHour}/hour · {g.reviews ? `★ ${g.rating}` : "No reviews"}</p>
              <div className="flex gap-2">
                <button className="btn-light" onClick={() => setEditing(g)}>Edit</button>
                <button className="btn-light" onClick={() => setRemoving(g)}>Remove</button>
              </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Bookings on my grounds</h2>
        <BookingTable bookings={bookings} role="owner" onChange={load} />
      </section>

      {removing && (
        <Modal title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="text-sm text-slate-600">Players will no longer see this ground. Old bookings are kept.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-light" onClick={() => setRemoving(null)}>Keep it</button>
            <button className="btn bg-red-600 hover:bg-red-700" onClick={() => remove(removing)}>Remove</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
