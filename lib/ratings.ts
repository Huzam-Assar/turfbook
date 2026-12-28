// Member 3: average rating per ground, calculated with aggregation
import Review from "@/models/Review";

type Doc = { _id: unknown; toObject: () => Record<string, unknown> };

export async function withRatings(grounds: Doc[]) {
  const rows = await Review.aggregate([
    { $match: { ground: { $in: grounds.map((g) => g._id) } } },
    { $group: { _id: "$ground", rating: { $avg: "$rating" }, reviews: { $sum: 1 } } },
  ]);
  const byId = new Map(rows.map((r) => [String(r._id), r]));
  return grounds.map((g) => ({
    ...g.toObject(),
    rating: Math.round((byId.get(String(g._id))?.rating ?? 0) * 10) / 10,
    reviews: byId.get(String(g._id))?.reviews ?? 0,
  }));
}
