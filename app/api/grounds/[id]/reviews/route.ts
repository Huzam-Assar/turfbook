// Member 3: public list of a ground's reviews
import { objectId, route } from "@/lib/api";
import Review from "@/models/Review";
import "@/models/User";

export const GET = route(async (_req, { id }) => {
  const reviews = await Review.find({ ground: objectId(id, "ground id") })
    .populate("player", "name") // only the name is shared, never email or phone
    .sort({ createdAt: -1 })
    .limit(20);
  return Response.json(reviews);
});
