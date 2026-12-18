# PackGo

**Plan a trip in India around the places you want to see, the time you have and the money you can spend.**

[Live demo](https://travel-plans-phi.vercel.app/) · [Run locally](#-getting-started) · [How to contribute](#-contributing) · [Open an issue](https://github.com/hitesh-kumar123/Travel-Plans-/issues/new/choose)

## Why I built PackGo

While testing PackGo, I kept seeing the same destination twice. Different places sometimes shared a photo, and some photos showed an entirely different landmark. If I couldn’t trust the card I was looking at, how could I use it to plan a trip?

I could have replaced the photos one by one. With hundreds of places, I’d be doing the same work again the next time the catalogue changed. So I started looking at how PackGo decides **which place a record belongs to**.

Take **Wonderla Amusement Park**. There’s one in Kochi and another in Bengaluru. Deleting the second result by name would erase a real destination. Picking the first photo by name could show someone the wrong park. PackGo now uses the name, city and state when merging records. When a name is ambiguous, the selected destination ID tells the trip which photo to use. If there’s no confident match, PackGo leaves the photo out.

The same photo can also turn up under two different URLs. I added checks that recognise a Wikimedia thumbnail and its original as the same image. The tests also compare the contents of locally stored photos, so renaming a file can’t hide a duplicate. Those checks now run across **338 destinations**. They catch repeated images, but a unique photo can still show the wrong place.

AI can suggest a list of places in seconds. The question I wanted PackGo to answer was **“Can I actually do this trip?”** That meant checking whether a stop fits before closing, leaving time to get there and showing how much of the budget is left.

### A trip I used to test it

For 1–3 January 2027 in Jaipur, I set a **₹10,000 budget for two people**, including ₹2,000 for return travel. I chose the Budget style, a Balanced pace and Heritage as an interest. I picked Hawa Mahal as the starting point and saved Jantar Mantar.

| Day one                      | What the planner allowed for                                 |
| ---------------------------- | ------------------------------------------------------------ |
| 9:00 am · Hawa Mahal         | An hour for the visit                                        |
| 10:15 am · Jantar Mantar     | A 15-minute travel buffer, then two hours at the observatory |
| 1:30 pm · Albert Hall Museum | Time for a midday break before the next visit                |

The planner suggested nine stops over three days. It estimated ₹2,400 for rooms, ₹2,400 for meals, ₹1,050 for local travel and ₹900 for entry tickets. With return travel, that came to **₹8,750**, leaving **₹1,250**. These are estimates. You can adjust the costs, change the stops and save a copy offline.

You can inspect the [Jaipur planning test](client/test/planner.test.js), the [catalogue checks](server/test/destinations.test.js) and the [scheduling code](client/src/services/planner.js).

### Where I could use your help

I’ve done my best to make PackGo useful on the road. If you know a place well, you might spot something I missed. Maybe a museum closes earlier in winter, a photo shows the wrong entrance or a short walk on the map takes half an hour in practice.

**Found a case PackGo gets wrong?** [Open an issue](https://github.com/hitesh-kumar123/Travel-Plans-/issues/new/choose) before you start coding. Tell me what you were trying to plan, what went wrong and how you’d improve it. A single example from your city can help everyone who visits it.

---

## 📑 Table of Contents

- [Why I built PackGo](#why-i-built-packgo)
- [A trip I used to test it](#a-trip-i-used-to-test-it)
- [Screenshots](#-screenshots) · [Features](#-features)
- [Tech stack](#tech-stack) · [Project structure](#project-structure)
- [Getting started](#-getting-started) · [Environment variables](#-environment-variables) · [Troubleshooting](#troubleshooting)
- [API endpoints](#-api-endpoints) · [Database models](#database-models) · [Security](#-security-features)
- [Design](#-design-highlights) · [Future enhancements](#-future-enhancements)
- [Contributing](#-contributing) · [Contributors](#-contributors) · [License](#-license) · [Author](#-author)

---

## 📸 Screenshots

### 🏠 Landing Page & Dashboard

|                 Landing Page                 |               Dashboard                |
| :------------------------------------------: | :------------------------------------: |
| ![Landing Page](assets/new-landing-page.png) | ![Dashboard](assets/new-dashboard.png) |

### 🗺️ Trip Detail & Expense Tracker

| Trip detail                            | Expense tracker                                |
| -------------------------------------- | ---------------------------------------------- |
| ![Trip detail](assets/trip_detail.png) | ![Expense tracker](assets/expense_tracker.png) |

---

## ✨ Features

### 🗺️ Trip Management

- Create, edit, and delete trips with **destination autocomplete**
- Status tracking — `Planned` · `Ongoing` · `Completed`
- Destination images fetched automatically from the seeded catalogue
- Per-trip budget allocation

### 💰 Expense Tracker

- Log expenses by category — `Food` · `Transport` · `Accommodation` · `Activities` · `Shopping`
- Budget utilization **progress bar** with overspend alerts
- Category totals and estimated INR spending for expenses in different currencies
- **Export expenses to CSV** for offline records

### 🌤️ Weather Forecast

- Real-time weather powered by **OpenWeatherMap API**
- 5-day forecast with weather condition icons
- Smart travel tips based on temperature & conditions

### 🌐 Live Translator

- Instant translation via **Google Translate API** (`google-translate-api-x`) — no API key needed
- **28+ languages** including Hindi, Spanish, French, Japanese, Arabic
- Auto language detection
- Common travel phrases quick-select
- Copy to clipboard with one click

### ✈️ Flights, stays and transport

- Guest itineraries and saved trips link to Google Flights, IndiGo, Air India, Booking.com, MakeMyTrip, IRCTC and redBus. Google Flights and Booking.com receive search details in the URL when opened. Check all details and prices on the provider’s site.
- Reservations and payments happen on the provider’s website. Save private booking references in Edit trip. PackGo does not need flight, hotel or payment API credentials.

### Planning with others and travelling offline

- In Share, use Plan together for a revocable editor link. Anyone signed in with the link can change stops. Reload to see saved changes. If another traveller saved first, review their changes before editing again.
- For offline access, serve the client production build on HTTPS or localhost with SPA fallback to `index.html`. Choose Save offline while connected, then open `/offline` in the same browser. The development server does not install the service worker.
- Device copies include notes, estimated costs and stops. Use a personal browser. Clearing site storage removes unsynced edits. Sync changes manually when connected. Maps, weather, bookings and live lookups need a network connection.
- Listed hours link to their sources where available. Travellers can check places and traffic on external maps. OSRM opens a route in a new tab for days with 2–10 mapped stops. Travel times and costs in the planner are estimates.
- For optional drive times, supply a dedicated TomTom Freemium Orbis Routing key in the server variable `TOMTOM_FREEMIUM_API_KEY`. Keep the account on Freemium without top-ups. A signed-in user must choose Drive time now to trigger a lookup. With no key or when the quota runs out, Maps traffic is still available.
- Find nearby places using the PackGo catalogue or configure OpenTripMap for additional results.

### 🔐 Authentication & Security

- **JWT-based** authentication with sign-in on session expiry
- Secure password hashing with **bcryptjs**
- Protected routes with middleware guard
- Profile management and password change
- Security headers via **Helmet** + API rate limiting

---

## Tech stack

PackGo uses React, Vite, Tailwind CSS and Leaflet in the browser. The Express API stores trips and destinations in MongoDB through Mongoose. The itinerary planner runs in the browser and needs no AI service or API key.

## Project structure

| If you want to improve                    | Start here                                                                                                | Check your change                                     |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Duplicate destinations and photo matching | [Catalogue rules](server/utils/destinationCatalog.js) and [photo updater](scripts/update_destinations.js) | [Destination tests](server/test/destinations.test.js) |
| Visit order, travel time and budgets      | [Planner](client/src/services/planner.js) and [opening hours](client/src/services/visitHours.js)          | [Planner tests](client/test/planner.test.js)          |
| Offline access                            | [Device copies](client/src/services/offlineTrips.js) and [service worker](client/worker.js)               | [Offline tests](client/test/offline.test.js)          |
| Shared itineraries                        | [Collaboration routes](server/routes/collaboration.js)                                                    | [API workflow tests](server/test/workflow.test.js)    |
| External booking searches                 | [Provider links](client/src/services/travelLinks.js)                                                      | [Link tests](client/test/travelLinks.test.js)         |

---

## 🚀 Getting Started

Use Node.js 22.13 or newer, npm and a local MongoDB instance or an Atlas development cluster. If you plan to contribute, [start with an issue](#-contributing) and use your fork when cloning.

### 1. Install dependencies

```bash
git clone https://github.com/hitesh-kumar123/Travel-Plans-.git
cd Travel-Plans-
npm ci
npm --prefix server ci
npm --prefix client ci
```

### 2. Configure the development environment

Create `server/.env` using [server/.env.example](server/.env.example) as a reference. Use a local development database and generate your own secret. Keep credentials out of issues and pull requests.

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/travel-planner
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
```

In `client/.env`, set `VITE_API_URL=http://localhost:5000/api` to point the client at your local server.

### 3. Load the destination catalogue

Preview the changes, then run the sync against your development database.

```bash
node server/seed.js --dry-run
node server/seed.js
```

The sync matches places by normalized name, city and state. It preserves unrelated records and keeps old links working when duplicates merge. Before changing existing records, it saves a local MongoDB Extended JSON backup under `tmp/destinations-*.json`. Merging duplicates needs a MongoDB replica set or Atlas for transactions.

From `server/`, run `node seed.js --dry-run` to preview database changes. Run `npm run destinations:refresh` to find missing photos and sync the catalogue. To preview photo matches alone, run `node ../scripts/update_destinations.js --dry-run`.

Add new places to `server/data/india_destinations.json` with a name, city, state and an empty `images` array. Coordinates help distinguish places with the same name. The updater checks Wikipedia titles and location, uses Wikimedia Commons photos, and skips conflicting matches. The site shows “Photo unavailable” when a photo fails to load.

For places without a suitable Commons photo, `client/src/data/placePhotos.json` maps the original URL to a local copy under `client/public/place-photos/` and a source page for attribution. The client tries the original URL if the local file fails. Run `npm test` in `server/` to check for missing and repeated photos before publishing.

### 4. Run the application

From the repository root, start each process in its own terminal.

```bash
# Terminal 1
npm --prefix server run dev
```

```bash
# Terminal 2
npm --prefix client run dev
```

Open the [Jaipur planner](http://localhost:5173/plan?city=Jaipur) to try a trip as a guest.

### 5. Check your changes

```bash
npm --prefix client test
npm --prefix server test
npm --prefix client run lint
npm --prefix server run lint
npm --prefix client run build
```

The API workflow test starts a separate local MongoDB process. Set `MONGOD_BINARY` to your `mongod` executable if the test reports that it was skipped.

---

## 🔑 Environment Variables

| Variable          | Required | Description                                                        |
| ----------------- | :------: | ------------------------------------------------------------------ |
| `PORT`            |    ✅    | Port for the Express server (default: `5000`)                      |
| `MONGO_URI`       |    ✅    | MongoDB connection string (local or Atlas)                         |
| `JWT_SECRET`      |    ✅    | Secret key for signing JWT tokens (use a long random string)       |
| `WEATHER_API_KEY` |    ❌    | OpenWeatherMap forecasts only                                      |
| `SMTP_HOST`       |    ❌    | SMTP server host for sending emails (ethereal fallback if omitted) |
| `SMTP_PORT`       |    ❌    | SMTP server port (default: `587`)                                  |
| `SMTP_SECURE`     |    ❌    | Use SSL/TLS (`true` or `false`, default: `false`)                  |
| `SMTP_USER`       |    ❌    | SMTP authentication username credential                            |
| `SMTP_PASS`       |    ❌    | SMTP authentication password credential                            |
| `FROM_EMAIL`      |    ❌    | Custom sender email address (default: `noreply@packgo.com`)        |
| `FROM_NAME`       |    ❌    | Custom sender display name (default: `PackGo`)                     |

---

## Troubleshooting

### MongoDB Connection Error

If you see:

```text
The uri parameter to openUri() must be a string, got undefined
```

Make sure your `.env` file exists and contains a valid MongoDB connection string.

### package.json Not Found

If npm reports:

```text
Could not read package.json
```

Verify that you are running commands from the correct project directory (`server/` or `client/`).

## 📡 API Endpoints

Base URL: `http://localhost:5000/api`

### 🔐 Authentication

| Method | Endpoint                     | Description                                      | Auth |
| ------ | ---------------------------- | ------------------------------------------------ | :--: |
| `POST` | `/auth/register`             | Register a new user                              |  ❌  |
| `POST` | `/auth/login`                | Login and receive JWT token                      |  ❌  |
| `GET`  | `/auth/profile`              | Get current user profile                         |  ✅  |
| `PUT`  | `/auth/profile`              | Update user profile                              |  ✅  |
| `PUT`  | `/auth/change-password`      | Change password                                  |  ✅  |
| `POST` | `/auth/request-email-change` | Initiate profile email update                    |  ✅  |
| `POST` | `/auth/verify-email-change`  | Confirm and execute pending profile email change |  ✅  |
| `POST` | `/auth/discard-email-change` | Cancel and discard pending profile email change  |  ✅  |
| `GET`  | `/auth/email-change-status`  | Query active profile email change status details |  ✅  |

### 🗺️ Trips

| Method   | Endpoint     | Description                          | Auth |
| -------- | ------------ | ------------------------------------ | :--: |
| `POST`   | `/trips`     | Create a new trip                    |  ✅  |
| `GET`    | `/trips`     | Get all trips for the logged-in user |  ✅  |
| `GET`    | `/trips/:id` | Get a trip by ID                     |  ✅  |
| `PUT`    | `/trips/:id` | Update a trip                        |  ✅  |
| `DELETE` | `/trips/:id` | Delete a trip                        |  ✅  |

### 💰 Expenses

| Method   | Endpoint                    | Description                       | Auth |
| -------- | --------------------------- | --------------------------------- | :--: |
| `GET`    | `/expenses`                 | Get all user expenses (analytics) |  ✅  |
| `POST`   | `/expenses`                 | Create a new expense              |  ✅  |
| `GET`    | `/expenses/trip/:tripId`    | Get expenses for a specific trip  |  ✅  |
| `GET`    | `/expenses/:id`             | Get expense by ID                 |  ✅  |
| `PUT`    | `/expenses/:id`             | Update an expense                 |  ✅  |
| `DELETE` | `/expenses/:id`             | Delete an expense                 |  ✅  |
| `GET`    | `/expenses/summary/:tripId` | Category-wise expense summary     |  ✅  |

### 🌤️ Weather

| Method | Endpoint                      | Description                | Auth |
| ------ | ----------------------------- | -------------------------- | :--: |
| `GET`  | `/weather/current/:location`  | Current weather for a city |  ❌  |
| `GET`  | `/weather/forecast/:location` | 5-day weather forecast     |  ❌  |

### 🌐 Translator

| Method | Endpoint                | Description                      | Auth |
| ------ | ----------------------- | -------------------------------- | :--: |
| `POST` | `/translator/translate` | Translate text between languages |  ❌  |
| `GET`  | `/translator/languages` | Get list of supported languages  |  ❌  |

### 📍 Destinations

| Method | Endpoint                  | Description                 | Auth |
| ------ | ------------------------- | --------------------------- | :--: |
| `GET`  | `/destinations`           | Get all destinations        |  ❌  |
| `GET`  | `/destinations/search?q=` | Search destinations by name |  ❌  |
| `GET`  | `/destinations/:id`       | Get destination by ID       |  ❌  |

### Places and traffic

| Method | Endpoint                 | Description                       | Auth |
| ------ | ------------------------ | --------------------------------- | :--: |
| `POST` | `/booking/places/search` | Find nearby attractions           |  ✅  |
| `GET`  | `/live`                  | Check traffic lookup availability |  ❌  |
| `POST` | `/live/traffic`          | Check drive time for listed stops |  ✅  |

Legacy flight and hotel searches and booking requests return HTTP 410 in every environment.

---

## Database Models

The Mongoose schemas are the reference for fields and validation.

- [Destination](server/models/Destination.js) stores place identity, location, images and visit details.
- [Trip](server/models/Trip.js) stores dates, planning preferences, itinerary stops and sharing settings.
- [Expense](server/models/Expense.js) records individual costs for a trip.
- [Packing list](server/models/PackingList.js) tracks items for a trip.
- [User](server/models/User.js) holds account details and saved places.

---

## 🔒 Security Features

Keep API keys on the server. A client variable prefixed with `VITE_` is visible to the browser. Use fictional trip details when sharing examples, and remove email addresses, tokens, booking references and private links from screenshots.

The [authentication middleware](server/middleware/auth.js) checks access tokens. The [collaboration routes](server/routes/collaboration.js) control editor access. Anyone signed in with an active editor link can change stops, so share it only with trusted people and revoke it when planning is finished.

---

## 🎨 Design Highlights

Travellers can browse destination cards, edit a day at a time and see stop order on a map. The itinerary shows known closures, timing conflicts and missing fees so travellers can review the plan before leaving.

## 🔮 Future Enhancements

If you want to help, here are three improvements to existing features worth discussing in an issue.

- Add missing opening hours with a source and the date checked.
- Improve travel estimates for places where the entrance is far from the map pin.
- Make offline changes easier to compare with edits made by a travel companion.

Longer-term ideas include AI-assisted planning, trip reminders, travel insurance links, a photo gallery, dark mode and a mobile app. The current [contribution guidelines](CONTRIBUTING.md) focus on improving existing features.

---

## 🤝 Contributing

**Every improvement starts with a GitHub issue.** This applies to bug fixes, catalogue corrections, UI changes and improvements to existing features. You’re welcome to report a problem even if you don’t know how to fix it.

1. [Search existing issues](https://github.com/hitesh-kumar123/Travel-Plans-/issues) first. If someone has already reported the problem, add your example there.
2. If the problem is new, [create an issue](https://github.com/hitesh-kumar123/Travel-Plans-/issues/new/choose) and explain it fully using the guide below.
3. If you want to implement the change, say so in the issue and **wait for assignment before starting work**. This gives us a chance to agree on the scope and avoid duplicate effort.
4. Once assigned, work on a branch in your fork. Test the change and open a pull request linking the issue with `Fixes #123`. Include before and after screenshots for UI changes.

### What to include in your issue

- **The problem and its impact.** What were you trying to do, and how did the result affect your trip?
- **A reproducible example.** Give the steps, city, place and any relevant dates, budget or device details. Use sample data and remove personal information.
- **Actual and expected results.** Describe what PackGo shows today and what a traveller should see instead.
- **Your proposed improvement.** If you have a fix in mind, explain how it would work and how you would test it. Include a source for a data correction or a screenshot, mockup or video for a UI change.

### Example issue

> **Let me adjust the travel buffer between two stops in Jaipur**
>
> In the Jaipur example above, Hawa Mahal ends at 10:00 am and Jantar Mantar starts at 10:15 am. My group needs 30 minutes to get there. I can edit the next start time, but I’d like to record why we need the extra time.
>
> I’d add an optional travel buffer for that journey. With a 30-minute buffer, a 10:15 am start should show a warning and a 10:30 am start should clear it. Removing the override should restore the estimated 15 minutes.

If you use AI to help with a change, make sure you can explain the result, test it yourself and disclose substantial AI assistance in the pull request.

Read the [contributing guidelines](CONTRIBUTING.md) for the full workflow and the [code of conduct](CODE_OF_CONDUCT.md) for community expectations. [Mentor guidelines](MENTOR_GUIDELINES.md) are also available.

---

## 💖 Contributors

Thanks to all the amazing people who contribute to **Travel-Plans** 🚀

<p align="center">
  <a href="https://github.com/hitesh-kumar123/Travel-Plans-/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=hitesh-kumar123/Travel-Plans-" alt="Contributors"/>
  </a>
</p>

<br>

## ⭐ Project Support

<p align="center">
  <a href="https://github.com/hitesh-kumar123/Travel-Plans-/stargazers">
    <img src="https://img.shields.io/github/stars/hitesh-kumar123/Travel-Plans-?style=social" alt="Stars">
  </a>
  &nbsp;&nbsp;
  <a href="https://github.com/hitesh-kumar123/Travel-Plans-/network/members">
    <img src="https://img.shields.io/github/forks/hitesh-kumar123/Travel-Plans-?style=social" alt="Forks">
  </a>
</p>

---

## 📄 License

This project is licensed under the **MIT License**.  
See the [LICENSE](LICENSE) file for full details.

---

## 👤 Author

<div align="center">

**Hitesh Kumar**

[![GitHub](https://img.shields.io/badge/GitHub-hitesh--kumar123-181717?style=for-the-badge&logo=github)](https://github.com/hitesh-kumar123/Travel-Plans-)

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Hitesh--Kumar-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/hitesh-kumar-dev/)

---

⭐ **If PackGo helped you, please give it a star — it means a lot!** ⭐

</div>
