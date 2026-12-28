# TurfBook

Book futsal, cricket and badminton grounds. Next.js, MongoDB (Mongoose), JWT.

## You need
- **Node.js 24** (or at least 22.18): https://nodejs.org
- **MongoDB**: MongoDB Community Server on your computer, or a free MongoDB Atlas cluster

## Run it
**Windows:** double-click `START.bat`. The steps below are the manual way.

1. Unzip, open the `turfbook` folder in VS Code and open a terminal.
2. `npm install`
3. Copy `.env.example` to `.env.local` (Windows: `copy .env.example .env.local`).
   - Change `JWT_SECRET` to any long sentence.
   - For Atlas, put your connection string in `MONGODB_URI`.
4. `npm run seed` adds demo data. **It erases existing users, grounds and bookings.**
5. Terminal 1: `npm run logs` (log server, port 4000)
6. Terminal 2: `npm run dev`, then open http://localhost:3000

## Demo accounts (password `demo123`)
| Role | Email |
|---|---|
| Admin | admin@turfbook.test |
| Ground owner | owner@turfbook.test |
| Player | player@turfbook.test, sara@turfbook.test |

## Features
- Booking: live slots, no double-booking, waitlist, weekly repeat, booking pass and check-in
- Players: find players, teams, cost split, loyalty reward, favourites, reviews
- Owners: peak pricing, promo codes, blocked slots, photos, review replies, earnings report with CSV
- Admin: ground approval, suspend users, complaints, statistics, activity log
- Also: notifications, tournaments, map, dark mode

## Who owns which files
| Member | Area | Files |
|---|---|---|
| 1 | Accounts, admin, notifications, complaints, tournaments, check-in, dark mode, Docker | models/User, Notification, Complaint, Tournament; api/auth, admin, stats, notifications, complaints, tournaments, checkin; log-server; lib/logger, validate, throttle, notify, fixtures; pages login, register, profile, admin, help, tournaments; Bell, ThemeToggle |
| 2 | Grounds and owner tools | models/Ground, Promo; api/grounds, favourites, promos, reviews/[id], reports; lib/ground-input, constants, owned; pages home, map, owner; GroundCard, GroundForm, OwnerTools |
| 3 | Bookings and players | models/Booking, Review, Waitlist, Team; api/bookings, find-players, waitlist, teams, reviews; lib/booking, rules, ratings; pages grounds/[id], bookings, find-players, teams; BookingTable, BookingExtras, Waitlist |

Shared: lib/api, db, client, useLoad, proxy.ts, NavBar, Modal, Toast, layout.

## Rules to know
- Free cancellation until 6 hours before the match; later ones are counted as late
- After every 5 played matches, 20% off one booking (does not add to a promo code; the bigger wins)
- A new ground is hidden until the admin approves it
- The map uses OpenStreetMap and needs internet

## Docker (optional)
With Docker Desktop running: `docker compose up --build`, then open http://localhost:3000. On Windows you can double-click RUN-DOCKER.bat instead (it uses port 3001 and loads demo data).
Load demo data with `docker compose exec -e MONGODB_URI=mongodb://mongo:27017/turfbook app node scripts/seed.ts`

## Signup rules
- Name: letters and spaces, 3 to 50
- Mobile: 11 digits starting with 03, one account per number
- Password: 8+ characters with a capital, a small letter and a number, no spaces
- 5 wrong logins lock that email for 15 minutes (restarting the app clears it)

## Fresh demo data
`RESET-DEMO.bat` (or `npm run seed`) **deletes everything** and reloads the sample grounds, bookings and reviews.

## Demo script for the teacher
1. Log in as player, pick a ground and a slot, request it.
2. Log in as owner, confirm it, and mark the past booking as played.
3. Log in as admin, show statistics and the activity log.
4. Open http://127.0.0.1:4000/logs, then /logs/1 and /logs/abc (Lab 1).

## If something fails
- `MONGODB_URI is missing`: `.env.local` was not created.
- `ECONNREFUSED 127.0.0.1:27017`: MongoDB is not running.
- "Log server is not running": start `npm run logs`.
