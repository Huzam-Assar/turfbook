"use client";
// Shared: menu changes with the user's role
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { Bell } from "./Bell";
import { ThemeToggle } from "./ThemeToggle";

const MENU = {
  guest: [["/", "Explore"], ["/map", "Map"], ["/tournaments", "Tournaments"]],
  player: [["/", "Explore"], ["/map", "Map"], ["/bookings", "My bookings"], ["/find-players", "Find players"], ["/teams", "Teams"], ["/tournaments", "Tournaments"], ["/help", "Help"]],
  owner: [["/", "Explore"], ["/map", "Map"], ["/owner", "Owner panel"], ["/tournaments", "Tournaments"], ["/help", "Help"]],
  admin: [["/", "Explore"], ["/map", "Map"], ["/admin", "Admin"], ["/tournaments", "Tournaments"]],
};

export function NavBar() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const path = usePathname();

  return (
    <header className="sticky top-0 z-40 bg-emerald-950/95 text-white backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-2">
        <Link href="/" className="mr-auto text-xl font-extrabold">⚽ Turf<span className="text-lime-300">Book</span></Link>
        <ThemeToggle />
        {!loading && !user && (
          <>
            <Link href="/login" className="rounded-lg px-3 py-1.5 text-sm font-semibold text-emerald-100 hover:text-white">Log in</Link>
            <Link href="/register" className="rounded-lg bg-lime-300 px-3 py-1.5 text-sm font-bold text-emerald-950">Sign up</Link>
          </>
        )}
        {user && (
          <>
            <Bell />
            <Link href="/profile" title="My profile" className="ml-1 grid size-9 place-items-center rounded-full bg-lime-300 font-bold text-emerald-950">{user.name[0].toUpperCase()}</Link>
            <button className="rounded-lg px-3 py-1.5 text-sm font-semibold text-emerald-100 hover:text-white" onClick={() => { signOut(); router.push("/login"); }}>Log out</button>
          </>
        )}
        <div className="flex w-full gap-1 overflow-x-auto">
          {MENU[user?.role ?? "guest"].map(([href, label]) => (
            <Link key={href} href={href} className={`rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${path === href ? "bg-white/15 text-white" : "text-emerald-100 hover:text-white"}`}>{label}</Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
