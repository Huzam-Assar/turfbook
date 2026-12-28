// Member 1: send a complaint; the admin sees all of them
import { HttpError, readBody, requireUser, route, text } from "@/lib/api";
import { notify } from "@/lib/notify";
import Complaint from "@/models/Complaint";
import User from "@/models/User";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const filter = user.role === "admin" ? {} : { user: user.id };
  return Response.json(await Complaint.find(filter).populate("user", "name email role").sort({ createdAt: -1 }));
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["player", "owner"]);
  const body = await readBody(req);
  const subject = text(body.subject, "Subject", 80);
  const message = text(body.message, "Message", 500);
  if ((await Complaint.countDocuments({ user: user.id, status: { $ne: "Resolved" } })) >= 5) {
    throw new HttpError(400, "You already have 5 complaints waiting");
  }
  const complaint = await Complaint.create({ user: user.id, subject, message });
  for (const admin of await User.find({ role: "admin" })) await notify(admin._id, `New complaint: ${subject}`, "/admin");
  return Response.json(complaint, { status: 201 });
});
