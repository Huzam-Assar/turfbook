// Member 1: the admin moves a complaint forward
import { HttpError, objectId, readBody, requireUser, route, text } from "@/lib/api";
import { notify } from "@/lib/notify";
import Complaint from "@/models/Complaint";

const NEXT: Record<string, string[]> = { Open: ["In review", "Resolved"], "In review": ["Resolved"], Resolved: [] };

export const PUT = route(async (req, { id }) => {
  await requireUser(req, ["admin"]);
  const complaint = await Complaint.findById(objectId(id, "complaint id"));
  if (!complaint) throw new HttpError(404, "Complaint not found");
  const body = await readBody(req);
  const status = text(body.status, "Status");
  if (!NEXT[complaint.status].includes(status)) throw new HttpError(400, `A ${complaint.status} complaint cannot become ${status}`);
  complaint.status = status;
  if (typeof body.response === "string") complaint.response = body.response.trim().slice(0, 500);
  await complaint.save();
  await notify(complaint.user, `Your complaint "${complaint.subject}" is now ${status}`, "/help");
  return Response.json(complaint);
});
