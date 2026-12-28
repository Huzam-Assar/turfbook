"use client";
// Member 1: edit profile and change password
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { digitsOnly, Field, PasswordField } from "@/components/Fields";
import { useToast } from "@/components/Toast";
import { api, type User } from "@/lib/client";
import { nameError, passwordError, phoneError } from "@/lib/validate";

export default function ProfilePage() {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <p>Please <Link className="underline" href="/login">log in</Link>.</p>;
  return <Profile key={user.id} user={user} />;
}

function Profile({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function save(e: React.FormEvent, body: object, message: string) {
    e.preventDefault();
    try {
      const data = await api<{ user: User }>("/auth/me", "PUT", body);
      updateUser(data.user);
      setCurrent("");
      setNext("");
      toast(message);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card flex items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-emerald-600 text-2xl font-bold text-white">{user.name[0].toUpperCase()}</span>
        <div>
          <h1 className="text-2xl font-extrabold">{user.name}</h1>
          <p className="text-slate-600">{user.email} · <span className="capitalize">{user.role}</span></p>
        </div>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <form noValidate className="card space-y-3" onSubmit={(e) => save(e, { name, phone }, "Profile saved")}>
          <h2 className="font-bold">Your details</h2>
          <Field label="Full name" value={name} error={nameError(name)} onChange={(e) => setName(e.target.value)} />
          <Field label="Mobile number" type="tel" inputMode="numeric" value={phone} error={phoneError(phone)} onChange={(e) => setPhone(digitsOnly(e.target.value))} />
          <button className="btn" disabled={!!(nameError(name) || phoneError(phone))}>Save details</button>
        </form>
        <form noValidate className="card space-y-3" onSubmit={(e) => save(e, { currentPassword: current, newPassword: next }, "Password changed")}>
          <h2 className="font-bold">Change password</h2>
          <PasswordField label="Current password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <PasswordField label="New password" autoComplete="new-password" strength value={next} onChange={(e) => setNext(e.target.value)} />
          <button className="btn" disabled={!current || !!passwordError(next)}>Change password</button>
        </form>
      </div>
    </div>
  );
}
