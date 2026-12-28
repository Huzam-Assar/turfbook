"use client";
// Member 1: keeps the logged-in user and shares it with every component
import { createContext, useContext, useEffect, useState } from "react";
import { api, type User } from "@/lib/client";

type Auth = {
  user: User | null;
  loading: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
  updateUser: (user: User) => void;
};

const AuthContext = createContext<Auth>({ user: null, loading: true, signIn: () => {}, signOut: () => {}, updateUser: () => {} });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On first load, check whether a saved token is still valid
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setLoading(false);
      return;
    }
    api<{ user: User }>("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  function signIn(token: string, next: User) {
    localStorage.setItem("token", token);
    setUser(next);
  }
  function signOut() {
    localStorage.removeItem("token");
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, signIn, signOut, updateUser: setUser }}>{children}</AuthContext.Provider>;
}
