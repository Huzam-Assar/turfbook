// Fills the database with demo data. WARNING: clears users, grounds and bookings first.
// Run with: npm run seed
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Booking from "../models/Booking.ts";
import Complaint from "../models/Complaint.ts";
import Notification from "../models/Notification.ts";
import Promo from "../models/Promo.ts";
import Team from "../models/Team.ts";
import Tournament from "../models/Tournament.ts";
import Waitlist from "../models/Waitlist.ts";
import Ground from "../models/Ground.ts";
import Review from "../models/Review.ts";
import User from "../models/User.ts";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Create .env.local first (copy .env.example)");
await mongoose.connect(uri);

await Promise.all([User.deleteMany({}), Ground.deleteMany({}), Booking.deleteMany({}), Review.deleteMany({})]);
await Promise.all([Complaint.deleteMany({}), Notification.deleteMany({}), Promo.deleteMany({}), Team.deleteMany({}), Tournament.deleteMany({}), Waitlist.deleteMany({})]);
await Waitlist.syncIndexes();
await Promo.syncIndexes();
await Review.syncIndexes();
await Booking.syncIndexes();
await User.syncIndexes();

const passwordHash = await bcrypt.hash("demo123", 10);
const [admin, owner, player, player2] = await User.create([
  { name: "Admin", email: "admin@turfbook.test", role: "admin", passwordHash },
  { name: "Bilal Owner", email: "owner@turfbook.test", role: "owner", phone: "03000000001", passwordHash },
  { name: "Ali Player", email: "player@turfbook.test", role: "player", phone: "03000000002", passwordHash },
  { name: "Sara Player", email: "sara@turfbook.test", role: "player", phone: "03000000003", passwordHash },
]);

const [arena, cricket, court] = await Ground.create([
  { owner: owner._id, name: "Green Arena", approval: "Approved", peakPrice: 3200, peakFrom: 18, lat: 33.6938, lng: 73.0551, area: "North Block", sport: "Futsal", pricePerHour: 2500, openHour: 9, closeHour: 23, description: "Floodlit 5-a-side turf with changing room.", amenities: ["Floodlights", "Parking", "Changing room", "Drinking water"] },
  { owner: owner._id, name: "Boundary Nets", approval: "Approved", lat: 33.7104, lng: 73.0479, area: "Canal Road", sport: "Cricket", pricePerHour: 1800, openHour: 8, closeHour: 22, description: "Indoor cricket nets with bowling machine.", amenities: ["Parking", "Equipment rental", "Washroom"] },
  { owner: owner._id, name: "Smash Court", approval: "Approved", lat: 33.7215, lng: 73.0433, area: "City Centre", sport: "Badminton", pricePerHour: 900, openHour: 10, closeHour: 21, description: "Two wooden courts, rackets for rent.", amenities: ["Changing room", "Equipment rental", "Drinking water"] },
]);

// Dates relative to today (Pakistan time), so the demo never goes out of date
const day = (offset: number) => new Date(Date.now() + 5 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
const booking = (ground: typeof arena, who: typeof player, offset: number, hour: number, status: string) => ({
  ground: ground._id, player: who._id, date: day(offset), hour, price: ground.pricePerHour, status, active: status !== "Cancelled",
  code: Math.random().toString(16).slice(2, 8).toUpperCase(),
});

const bookings = await Booking.create([
  booking(arena, player, -3, 18, "Played"),
  booking(arena, player2, -2, 19, "Played"),
  booking(cricket, player, -2, 16, "Played"),
  booking(arena, player2, -1, 20, "Confirmed"), // past: owner can mark it Played
  booking(arena, player, 2, 18, "Confirmed"),
  booking(cricket, player2, 2, 17, "Requested"), // owner can confirm it
  booking(arena, player, 3, 21, "Cancelled"),
  booking(court, player2, -4, 12, "Played"),
  booking(court, player, -5, 17, "Played"),
]);

// Reviews for some played bookings (one is left for you to review in the demo)
const review = (i: number, rating: number, comment: string) => ({
  booking: bookings[i]._id, ground: bookings[i].ground, player: bookings[i].player, rating, comment,
});
await Review.create([
  review(0, 5, "Great turf and bright lights. We will come again."),
  review(1, 4, "Good game. Parking fills up in the evening."),
  review(7, 4, "Clean wooden courts."),
]);

// Extras for the demo
await Booking.updateOne({ _id: bookings[4]._id }, { lookingFor: 2, lookingNote: "Need a goalkeeper and one defender" });
const lastDay = day(60);
await Promo.create({ ground: arena._id, code: "WELCOME10", percent: 10, expires: lastDay });
await Team.create({ name: "Night Owls", captain: player._id, members: [player2._id] });
await Tournament.create({
  organiser: owner._id, ground: arena._id, name: "Winter Futsal Cup", date: day(12), fee: 2000, maxTeams: 8,
  teams: [{ name: "Night Owls", captain: player._id }, { name: "Falcons", captain: player2._id }],
});
await Complaint.create({ user: player2._id, subject: "Lights were off", message: "One floodlight did not work during our match." });
await Notification.create([
  { user: player._id, text: "Welcome to TurfBook! Use code WELCOME10 at Green Arena.", link: "/" },
  { user: owner._id, text: "Sara Player asked for a slot at Boundary Nets", link: "/owner" },
  { user: admin._id, text: "New complaint: Lights were off", link: "/admin" },
]);

console.log("Demo data added. Every demo account uses the password: demo123");
console.log("admin@turfbook.test | owner@turfbook.test | player@turfbook.test | sara@turfbook.test");
await mongoose.disconnect();
