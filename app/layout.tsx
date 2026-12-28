// Shared layout around every page
import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { NavBar } from "@/components/NavBar";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

export const metadata: Metadata = { title: "TurfBook", description: "Book sports grounds online" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <AuthProvider>
          <ToastProvider>
            <NavBar />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
            <footer className="bg-emerald-950 py-6 text-center text-sm text-emerald-200">
              <strong className="text-white">TurfBook</strong> · Futsal, cricket and badminton · Advanced Web Technologies project
            </footer>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
