"use client";
// Member 1: send a complaint and follow its status
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ComplaintList, type Complaint } from "@/components/Complaints";
import { api } from "@/lib/client";
import { useLoad } from "@/lib/useLoad";

export default function Help() {
  const { user, loading } = useAuth();
  const { data, run } = useLoad<Complaint[]>(user ? "/complaints" : null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  if (loading) return <p>Loading...</p>;
  if (!user) return <p>Please <Link className="underline" href="/login">log in</Link>.</p>;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => api("/complaints", "POST", { subject, message }), "Sent to the admin")) {
      setSubject("");
      setMessage("");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-extrabold">Help and complaints</h1>
      {user.role !== "admin" && (
        <form className="card space-y-3" onSubmit={send}>
          <label className="label">Subject<input className="input" maxLength={80} required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
          <label className="label">What happened?<textarea className="input" rows={3} maxLength={500} required value={message} onChange={(e) => setMessage(e.target.value)} /></label>
          <button className="btn">Send</button>
        </form>
      )}
      <div className="card"><h2 className="font-bold">My complaints</h2><ComplaintList items={data ?? []} /></div>
    </div>
  );
}
