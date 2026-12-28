// Member 2: the admin approves or rejects a new ground
import { HttpError, readBody, requireUser, route, text } from "@/lib/api";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/notify";
import { ownedGround } from "@/lib/owned";

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["admin"]);
  const ground = await ownedGround(id, user);
  const approval = text((await readBody(req)).approval, "Decision");
  if (approval !== "Approved" && approval !== "Rejected") throw new HttpError(400, "Choose Approved or Rejected");
  ground.approval = approval;
  await ground.save();
  await notify(ground.owner, `${ground.name} was ${approval.toLowerCase()} by the admin`, "/owner");
  await logActivity("ground.approval", user.email, `${ground.name}: ${approval}`);
  return Response.json(ground);
});
