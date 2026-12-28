"use client";
// Member 1: dark mode. The choice is remembered in the browser
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme") === "dark";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  function toggle() {
    setDark(!dark);
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem("theme", dark ? "light" : "dark");
  }

  return (
    <button onClick={toggle} aria-label="Dark mode" aria-pressed={dark} className="grid size-9 place-items-center rounded-full hover:bg-white/10">
      {dark ? "☀️" : "🌙"}
    </button>
  );
}
