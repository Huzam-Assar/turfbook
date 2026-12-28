"use client";
// Member 1: admin dashboard
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { BookingTable } from "@/components/BookingTable";
import { ComplaintList, type Complaint } from "@/components/Complaints";
import { Stats } from "@/components/Stats";
import { useToast } from "@/components/Toast";
import { api, type Booking, type Ground, type User } from "@/lib/client";

type Account = User & { _id: string; suspended?: boolean; lateCancels?: number };
type Log = { id: number; action: string; user: string; details: string; date: string };

export default function Admin() {
  const { user, loading } = useAuth();
  const [users, setUsers] = useState<Account[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [logError, setLogError] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [grounds, setGrounds] = useState<Ground[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const toast = useToast();

  const load = useCallback(() => {
    if (user?.role !== "admin") return;
    api<Account[]>("/admin/users").then(setUsers).catch((e) => setError(e.message));
    api<Booking[]>("/bookings").then(setBookings).catch((e) => setError(e.message));
    api<Log[]>("/admin/logs").then((l) => { setLogs(l); setLogError(""); }).catch((e) => setLogError(e.message));
    api<Ground[]>("/grounds?mine=1").then(setGrounds).catch((e) => setError(e.message));
    api<Complaint[]>("/complaints").then(setComplaints).catch((e) => setError(e.message));
    setVersion((v) => v + 1);
  }, [user]);
  useEffect(load, [load]);

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      toast(message);
    } catch (e) {
      toast((e as Error).message, "error");
    }
    load();
  }

  const pending = grounds.filter((g) => g.approval === "Pending");

  if (loading) return <p>Loading...</p>;
  if (user?.role !== "admin") return <p>Please <Link className="underline" href="/login">log in</Link> as the admin.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Admin dashboard</h1>
        <p className="text-slate-600">{users.length} users · {bookings.length} bookings</p>
      </div>
      <Stats refresh={version} />
      {error && <p className="error">{error}</p>}

      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Grounds waiting for approval</h2>
          {!pending.length && <p className="text-sm text-slate-500">None.</p>}
          {pending.map((g) => (
            <div key={g._id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span><strong>{g.name}</strong> · {g.area} · {g.sport} · Rs {g.pricePerHour}</span>
              <span className="flex gap-1">
                <button className="btn" onClick={() => run(() => api(`/grounds/${g._id}/approval`, "PUT", { approval: "Approved" }), "Approved")}>Approve</button>
                <button className="btn-light" onClick={() => run(() => api(`/grounds/${g._id}/approval`, "PUT", { approval: "Rejected" }), "Rejected")}>Reject</button>
              </span>
            </div>
          ))}
        </section>
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Complaints</h2>
          <ComplaintList items={complaints} run={run} />
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">All bookings</h2>
        <BookingTable bookings={bookings} role="admin" onChange={load} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Users</h2>
          <ul className="divide-y text-sm">
            {users.map((u) => (
              <li key={u._id} className="flex items-center justify-between gap-2 py-1.5">
                <span>{u.name} ({u.email}){u.lateCancels ? ` · ${u.lateCancels} late` : ""}</span>
                <span className="flex items-center gap-2">
                  <span className="text-slate-500">{u.role}</span>
                  {u.role !== "admin" && (
                    <button className={u.suspended ? "text-emerald-700" : "text-red-600"} onClick={() => run(() => api(`/admin/users/${u._id}`, "PUT", { suspended: !u.suspended }), u.suspended ? "Restored" : "Suspended")}>
                      {u.suspended ? "Restore" : "Suspend"}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Recent activity</h2>
          {logError && <p className="error">{logError}</p>}
          <ul className="divide-y text-sm">
            {logs.map((l) => (
              <li key={l.id} className="py-1.5"><strong>{l.action}</strong> {l.user} <span className="text-slate-500">{l.details}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
