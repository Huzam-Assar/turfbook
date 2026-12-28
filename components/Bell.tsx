"use client";
// Member 1: notification bell. It asks the API for news every 8 seconds
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Item = { _id: string; text: string; link: string; read: boolean; createdAt: string };

export function Bell() {
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    api<{ items: Item[]; unread: number }>("/notifications")
      .then((d) => { setItems(d.items); setUnread(d.unread); })
      .catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer); // stop when the user logs out
  }, [load]);

  async function toggle() {
    setOpen(!open);
    if (!open && unread) {
      await api("/notifications", "PUT").catch(() => {});
      setUnread(0);
    }
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-label={`Notifications, ${unread} unread`} aria-expanded={open} className="relative grid size-9 place-items-center rounded-full hover:bg-white/10">
        🔔
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 rounded-full bg-red-500 px-1.5 text-[10px] font-bold">{unread}</span>}
      </button>
      {open && (
        <div className="card fixed top-16 right-2 z-50 max-h-96 w-[min(92vw,20rem)] overflow-auto p-2 text-slate-900 shadow-xl">
          {!items.length && <p className="p-3 text-sm text-slate-500">Nothing yet.</p>}
          {items.map((n) => (
            <Link key={n._id} href={n.link} onClick={() => setOpen(false)} className="block rounded-lg p-2 text-sm hover:bg-slate-100">
              {n.text}
              <span className="block text-xs text-slate-400">{new Date(n.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
