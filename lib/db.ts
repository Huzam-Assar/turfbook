// Shared: one MongoDB connection reused by every API route
import mongoose from "mongoose";

const cache = globalThis as unknown as { mongoosePromise?: Promise<typeof mongoose> };

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing. Copy .env.example to .env.local");
  if (!cache.mongoosePromise) {
    cache.mongoosePromise = mongoose.connect(uri).catch((error) => {
      cache.mongoosePromise = undefined; // try again on the next request
      throw error;
    });
  }
  return cache.mongoosePromise;
}
