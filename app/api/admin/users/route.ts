// Member 1: admin only
import { requireUser, route } from "@/lib/api";
import User from "@/models/User";

export const GET = route(async (req) => {
  await requireUser(req, ["admin"]);
  return Response.json(await User.find().sort({ createdAt: -1 }));
});
