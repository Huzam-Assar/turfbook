// Member 1: your notifications, and marking them as read
import { requireUser, route } from "@/lib/api";
import Notification from "@/models/Notification";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const items = await Notification.find({ user: user.id }).sort({ createdAt: -1 }).limit(15);
  const unread = await Notification.countDocuments({ user: user.id, read: false });
  return Response.json({ items, unread });
});

export const PUT = route(async (req) => {
  const user = await requireUser(req);
  await Notification.updateMany({ user: user.id, read: false }, { read: true });
  return Response.json({ message: "Read" });
});
