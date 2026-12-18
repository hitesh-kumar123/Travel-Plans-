const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { mkdtemp, rm } = require("node:fs/promises");
const { existsSync } = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const mongoose = require("mongoose");
const net = require("node:net");
const nodemailer = require("nodemailer");

const binary =
  process.env.MONGOD_BINARY ||
  (process.platform === "win32"
    ? "C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe"
    : "/usr/bin/mongod");

test(
  "PackGo API with an isolated local MongoDB",
  {
    skip:
      !existsSync(binary) &&
      "Set MONGOD_BINARY to run the local integration test",
    timeout: 60000,
  },
  async (t) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "packgo-integration-"));
    const socket = net.createServer();
    socket.listen(0, "127.0.0.1");
    await once(socket, "listening");
    const { port } = socket.address();
    socket.close();
    await once(socket, "close");
    const mongo = spawn(
      binary,
      [
        "--dbpath",
        dir,
        "--bind_ip",
        "127.0.0.1",
        "--port",
        String(port),
        "--logpath",
        path.join(dir, "test.log"),
        "--wiredTigerCacheSizeGB",
        "0.25",
      ],
      { windowsHide: true, stdio: "ignore" },
    );
    let http;
    t.after(async () => {
      if (http) await new Promise((resolve) => http.close(resolve));
      await mongoose.disconnect();
      if (mongo.exitCode === null && mongo.signalCode === null) {
        const closed = once(mongo, "close");
        mongo.kill();
        await closed;
      }
      await rm(dir, { recursive: true, force: true, maxRetries: 4 });
    });
    const url = "mongodb://127.0.0.1:" + port + "/packgo_test";
    Object.assign(process.env, {
      MONGO_URI: url,
      JWT_SECRET: require("node:crypto").randomBytes(32).toString("hex"),
      NODE_ENV: "test",
      OPENTRIPMAP_API_KEY: "",
      TOMTOM_FREEMIUM_API_KEY: "",
      EMAIL_SERVICE: "gmail",
      EMAIL_USER: "test@example.org",
      EMAIL_PASS: "local",
      FRONTEND_URL: "http://localhost:5173",
    });
    let mail;
    t.mock.method(nodemailer, "createTransport", () => ({
      sendMail: async (message) => {
        mail = message;
        return { accepted: [message.to] };
      },
    }));
    const app = require("../server");
    await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
    const Destination = require("../models/Destination");
    const [place] = await Destination.create([
      {
        name: "Hawa Mahal",
        coordinates: { lat: 26.9239, lon: 75.826 },
        city: "Jaipur",
        state: "Rajasthan",
        zone: "Northern",
        significance: "Historical",
        rating: 4.8,
        images: ["/test.jpg"],
        entrance_fee_inr: 50,
      },
    ]);
    http = app.listen(0, "127.0.0.1");
    await once(http, "listening");
    const base = "http://127.0.0.1:" + http.address().port + "/api/";
    let token = "";
    async function call(method, route, data, status = 200) {
      const response = await fetch(base + route, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: data ? JSON.stringify(data) : undefined,
      });
      assert.equal(
        response.status,
        status,
        method + " " + route.split("/")[0] + " returned " + response.status,
      );
      return response.json();
    }
    const credentials = {
      email: "guest@example.org",
      password: "Example!843d",
    };
    const signup = await call(
      "POST",
      "auth/register",
      { name: "Demo Traveller", ...credentials },
      201,
    );
    assert.ok(signup.token);
    token = (await call("POST", "auth/login", credentials)).token;
    assert.equal(
      (await call("PUT", "auth/profile", { name: "Test Traveller" })).name,
      "Test Traveller",
    );
    assert.deepEqual(
      (await call("PUT", "saved/" + place.id, { saved: true })).ids,
      [place.id],
    );
    await call("PUT", "saved/" + place.id, { saved: true });
    assert.deepEqual((await call("GET", "saved")).ids, [place.id]);
    assert.equal(
      (
        await call(
          "GET",
          "destinations?tab=popular&ids=" + place.id + "&page=1",
        )
      ).total,
      1,
    );
    assert.deepEqual(
      (await call("PUT", "saved/" + place.id, { saved: false })).ids,
      [],
    );
    const poi = await call("POST", "booking/places/search", {
      destination: "Jaipur",
      categories: ["HISTORICAL"],
    });
    assert.equal(poi.places[0].price, 50);
    for (const endpoint of [
      "flights/search",
      "flights/book",
      "hotels/search",
      "hotels/book",
    ]) {
      const retired = await call("POST", "booking/" + endpoint, {}, 410);
      assert.match(retired.msg, /No reservation was made/);
    }
    assert.deepEqual(await call("GET", "live"), { traffic: false });
    await call("POST", "live/traffic", { ids: [place.id] }, 503);
    process.env.TOMTOM_FREEMIUM_API_KEY = "test-only";
    assert.deepEqual(await call("GET", "live"), { traffic: true });
    const second = await Destination.create({
      name: "Jantar Mantar",
      state: "Rajasthan",
      city: "Jaipur",
      coordinates: { lat: 26.924, lon: 75.824 },
    });
    const mock = t.mock.method(
      require("axios"),
      "post",
      async (url, body, config) => {
        assert.equal(config.headers["TomTom-Api-Key"], "test-only");
        assert.equal(config.headers["TomTom-Api-Version"], "3");
        assert.equal(
          url,
          "https://api.tomtom.com/maps/orbis/routing/routes/calculate",
        );
        assert.equal(body.traffic, "live");
        assert.deepEqual(
          body.routePlanningLocations.origin.coordinates,
          [75.826, 26.9239],
        );
        assert.deepEqual(
          body.routePlanningLocations.destination.coordinates,
          [75.824, 26.924],
        );
        return {
          data: {
            routes: [
              {
                summary: { lengthInMeters: 1200, travelDurationInSeconds: 390 },
              },
            ],
          },
        };
      },
    );
    await call("POST", "live/traffic", { ids: ["not-valid", place.id] }, 400);
    assert.equal(
      (await call("POST", "live/traffic", { ids: [place.id, second.id] }))
        .minutes,
      7,
    );
    mock.mock.mockImplementationOnce(async () => {
      throw Error("quota");
    });
    const fallback = await call(
      "POST",
      "live/traffic",
      { ids: [place.id, second.id] },
      502,
    );
    assert.match(fallback.msg, /Maps traffic/);
    mock.mock.restore();
    await second.deleteOne();
    const trip = await call("POST", "trips", {
      destination: "Hawa Mahal",
      destinationId: place.id,
      startDate: "2090-01-01",
      endDate: "2090-01-04",
      budget: 2500,
      planning: {
        origin: "Private start",
        travellers: 2,
        style: "Budget",
        pace: "Balanced",
        room: 1200,
        food: 400,
        local: 350,
        interests: ["Heritage"],
      },
      transportation: { type: "Train" },
      accommodation: { name: "Private hotel" },
    });
    assert.equal(trip.destinationCity, "Jaipur");
    assert.equal(trip.planning.travellers, 2);
    assert.equal(trip.transportation.type, "Train");
    const route = "trips/" + trip._id;
    const edited = await call("PUT", route, {
      budget: 3000,
      description: "Private note",
      activities: [
        {
          name: "Museum",
          notes: "Private details",
          date: "2090-01-03",
          time: "09:30",
          duration: 90,
          coordinates: { lat: 26.92, lon: 75.82 },
          placeId: place.id,
          fee: 50,
        },
        { name: "Walk", date: "2090-01-02" },
      ],
    });
    assert.equal(edited.budget, 3000);
    const restored = await call("GET", route);
    assert.equal(restored.activities[0].coordinates.lat, 26.92);
    assert.equal(restored.activities[0].time, "09:30");
    assert.equal(restored.activities[0].fee, 50);
    await call(
      "PUT",
      route,
      { activities: [{ time: "09:70", date: "2090-01-02", name: "Bad time" }] },
      400,
    );
    await call(
      "PUT",
      route,
      { planning: { ...trip.planning, travellers: 0 } },
      400,
    );
    await call("PUT", route, { endDate: "2090-01-01" }, 400);
    assert.equal((await call("GET", "trips")).data[0].images[0], "/test.jpg");
    const expense = await call("POST", "expenses", {
      trip: trip._id,
      amount: 75,
      category: "Food",
      currency: "INR",
      date: "2090-01-04",
    });
    assert.equal(
      (await call("GET", "expenses/summary/" + trip._id))[0].totalAmount,
      75,
    );
    const expenseRoute = "expenses/" + expense._id;
    await call("PUT", expenseRoute, { amount: "3invalid" }, 400);
    await call("PUT", expenseRoute, { category: "Unknown" }, 400);
    await call("PUT", expenseRoute, { date: "2090-01-05" }, 400);
    await call("PUT", expenseRoute, {
      date: "2090-01-04T20:00:00Z",
      description: "Meal",
      amount: 125,
    });
    assert.equal(
      (await call("PUT", expenseRoute, { description: "" })).description,
      "",
    );
    assert.equal(
      (await call("GET", "expenses/summary/" + trip._id))[0].totalAmount,
      125,
    );
    await call("PUT", route, { endDate: "2090-01-03" }, 400);
    const pack = "packing/" + trip._id;
    assert.deepEqual((await call("GET", pack)).items, []);
    const item = (await call("POST", pack + "/items", { name: "Water" }))
      .items[0];
    await call("POST", pack + "/items", { name: "water" }, 400);
    assert.equal(
      (await call("PATCH", pack + "/items/" + item._id)).items[0].packed,
      true,
    );
    const list = await call("POST", pack + "/template", { template: "beach" });
    assert.equal(
      (await call("POST", pack + "/template", { template: "beach" })).items
        .length,
      list.items.length,
    );
    const link = (await call("POST", route + "/share")).shareToken;
    const manage = "collaboration/manage/" + trip._id;
    const access = await call("PUT", manage, { enabled: true });
    const editLink = "collaboration/" + access.editorToken;
    assert.notEqual(access.editorToken, link);
    const owner = token;
    token = "";
    await call("GET", editLink, undefined, 401);
    const shared = await call("GET", "trips/share/" + link);
    assert.deepEqual(
      shared.activities.map((a) => a.name),
      ["Walk", "Museum"],
    );
    assert.equal(shared.activities[1].time, "09:30");
    assert.ok(!("fee" in shared.activities[1]));
    assert.ok(!("coordinates" in shared.activities[1]));
    for (const key of [
      "planning",
      "user",
      "budget",
      "editorToken",
      "shareToken",
      "description",
      "accommodation",
      "transportation",
    ])
      assert.ok(!(key in shared));
    assert.ok(!JSON.stringify(shared).includes("Private"));
    token = (
      await call(
        "POST",
        "auth/register",
        {
          ...credentials,
          name: "Second Traveller",
          email: "second@example.org",
        },
        201,
      )
    ).token;
    await call("GET", pack, undefined, 404);
    await call("GET", route, undefined, 403);
    assert.deepEqual((await call("GET", "saved")).ids, []);
    await call("PUT", manage, { enabled: false }, 404);
    const view = await call("GET", editLink);
    assert.ok(!JSON.stringify(view).includes("Private"));
    assert.ok(!view.user && !view.planning && !view.editorToken);
    const invalid = {
      ...view,
      activities: [...view.activities, { name: "Outside", date: "2091-01-01" }],
    };
    await call("PUT", editLink, invalid, 400);
    const payload = {
      ...view,
      activities: [
        ...view.activities.map((a) => ({
          ...a,
          notes: "overwrite",
          fee: 9999,
        })),
        { name: "Lunch", time: "13:00", date: "2090-01-02" },
      ],
    };
    const updated = await call("PUT", editLink, payload);
    assert.equal(updated.activities.length, 3);
    assert.equal(updated.activities[2].name, "Lunch");
    await call("PUT", editLink, payload, 409);
    await call("PUT", editLink, { ...updated, activities: [] }, 400);
    token = owner;
    const check = await call("GET", route);
    assert.equal(check.activities[0].notes, "Private details");
    assert.equal(check.activities[0].fee, 50);
    await call("PUT", route, { revision: view.revision, activities: [] }, 409);
    await call("PUT", manage, { enabled: false });
    await call("GET", editLink, undefined, 404);
    await call("PUT", editLink, updated, 404);
    await call("PUT", route + "/share-toggle", { enabled: false });
    await call("GET", "trips/share/" + link, undefined, 404);
    assert.notEqual((await call("POST", route + "/share")).shareToken, link);
    await call("DELETE", "expenses/" + expense._id);
    await call("DELETE", route);
    assert.equal((await call("GET", "trips")).data.length, 0);
    assert.equal(await require("../models/PackingList").countDocuments({}), 0);
    await call("POST", "auth/forgot-password", { email: credentials.email });
    const resetToken = mail.text.match(/reset-password\/([a-f0-9]+)/)[1];
    const password = "Replacement!24";
    token = (
      await call("PUT", "auth/reset-password/" + resetToken, { password })
    ).token;
    await call("POST", "auth/request-email-change", {
      email: "changed@example.org",
    });
    await call("POST", "auth/verify-email-change", {
      otpCode: mail.text.match(/\b\d{6}\b/)[0],
    });
    assert.ok(
      (
        await call("POST", "auth/login", {
          email: "changed@example.org",
          password,
        })
      ).token,
    );
  },
);
