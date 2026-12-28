"use client";
// Member 1: one form used for both login and signup
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type User } from "@/lib/client";
import { emailError, nameError, passwordError, phoneError } from "@/lib/validate";
import { useAuth } from "./AuthProvider";
import { digitsOnly, Field, PasswordField } from "./Fields";
import { useToast } from "./Toast";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { signIn } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const signup = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", phone: "", role: "player" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const errors: Record<string, string> = {
    email: emailError(form.email),
    password: signup ? passwordError(form.password) : form.password ? "" : "Enter your password",
    ...(signup && {
      name: nameError(form.name),
      phone: phoneError(form.phone),
      confirm: form.confirm === form.password && form.confirm ? "" : "Passwords do not match",
    }),
  };
  // An error appears after the user has left the box (or pressed the button)
  const show = (key: string) => (touched[key] ? errors[key] : "");
  const bind = (key: keyof typeof form) => ({
    name: key,
    value: form[key],
    error: show(key),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [key]: key === "phone" ? digitsOnly(e.target.value) : e.target.value }),
    onBlur: () => setTouched((t) => ({ ...t, [key]: true })),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true, confirm: true, phone: true });
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true);
    setError("");
    try {
      const data = await api<{ token: string; user: User }>(`/auth/${mode}`, "POST", form);
      signIn(data.token, data.user);
      toast(`Welcome, ${data.user.name.split(" ")[0]}!`);
      router.push({ player: "/", owner: "/owner", admin: "/admin" }[data.user.role]);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="pop mx-auto grid max-w-4xl overflow-hidden rounded-3xl border bg-white shadow-xl md:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-linear-to-br from-emerald-600 to-emerald-950 p-8 text-white md:flex">
        <h2 className="text-3xl leading-tight font-extrabold">Your next match<br />starts here.</h2>
        <ul className="space-y-3 text-emerald-50">
          <li>⚽ Live free slots, no phone calls</li>
          <li>🔒 No double bookings, ever</li>
          <li>⭐ Honest reviews from real players</li>
          <li>💵 Pay at the ground</li>
        </ul>
      </aside>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{signup ? "Create your account" : "Welcome back"}</h1>
        {signup && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {[["player", "⚽ I want to play"], ["owner", "🏟️ I own a ground"]].map(([value, label]) => (
                <button type="button" key={value} aria-pressed={form.role === value} onClick={() => setForm({ ...form, role: value })} className={`chip ${form.role === value ? "chip-on" : ""}`}>{label}</button>
              ))}
            </div>
            <Field label="Full name" autoComplete="name" placeholder="Ali Khan" {...bind("name")} />
            <Field label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel" placeholder="03001234567" {...bind("phone")} />
          </>
        )}
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...bind("email")} />
        <PasswordField label="Password" strength={signup} autoComplete={signup ? "new-password" : "current-password"} {...bind("password")} />
        {signup && <PasswordField label="Confirm password" autoComplete="new-password" {...bind("confirm")} />}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn py-3" disabled={busy}>{busy ? "Please wait..." : signup ? "Create account" : "Log in"}</button>
        <p className="text-center text-sm text-slate-600">
          {signup ? "Already registered? " : "New to TurfBook? "}
          <Link className="font-bold text-emerald-700 hover:underline" href={signup ? "/login" : "/register"}>{signup ? "Log in" : "Create an account"}</Link>
        </p>
      </form>
    </div>
  );
}
