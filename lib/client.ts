// Shared "service": every page calls the REST API through this one function
// (the React counterpart of an Angular service)
export type User = {
  id: string; name: string; email: string; role: "player" | "owner" | "admin";
  phone: string; favourites: string[];
};
export type Ground = {
  _id: string; name: string; area: string; sport: string; pricePerHour: number;
  openHour: number; closeHour: number; description: string;
  amenities: string[]; rating: number; reviews: number;
  peakPrice?: number; peakFrom?: number; lat?: number; lng?: number; photos?: string[];
  approval?: "Pending" | "Approved" | "Rejected";
  blocked?: { _id: string; date: string; hour: number; reason: string }[];
};
export type Booking = {
  _id: string; date: string; hour: number; price: number; reviewed?: boolean;
  status: "Requested" | "Confirmed" | "Played" | "Cancelled";
  code?: string; teamName?: string; discount?: number; lateCancel?: boolean;
  shares?: { name: string; amount: number; paid: boolean }[];
  lookingFor?: number; lookingNote?: string;
  joiners?: { status: "Requested" | "Accepted" | "Declined"; player: { _id: string; name: string; phone?: string } | null }[];
  ground: { _id: string; name: string; area: string; sport: string } | null;
  player: { _id: string; name: string; email: string; phone?: string } | null;
};

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data as T;
}

export type Review = { _id: string; rating: number; comment: string; createdAt: string; reply?: string; player: { name: string } | null };
