const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const nodemailer = require("nodemailer");
const Destination = require("../models/Destination");

async function start(t, route) {
  const app = express();
  app.use(express.json(), route);
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  t.after(() => server.close());
  return "http://127.0.0.1:" + server.address().port + "/";
}

test("popular, cultural and saved filters work with paginated discovery", async (t) => {
  const base = await start(t, require("../routes/destinations"));
  let filter, sort, skip, limit;
  t.mock.method(Destination, "countDocuments", async () => 12);
  t.mock.method(Destination, "find", (query) => {
    filter = query;
    return {
      sort(value) {
        sort = value;
        return this;
      },
      skip(value) {
        skip = value;
        return this;
      },
      limit(value) {
        limit = value;
        return [];
      },
    };
  });
  const result = await (
    await fetch(base + "?tab=popular&zone=North+India&page=2&limit=9")
  ).json();
  assert.equal(result.totalPages, 2);
  assert.equal(filter.rating.$gte, 4.7);
  assert.equal(sort.rating, -1);
  assert.equal(skip, 9);
  assert.equal(limit, 9);
  assert.ok(filter.zone.test("Northern"));
  await fetch(base + "?search=Maharashtra&page=1");
  const state = filter.$or.find((item) => item.state).state;
  assert.ok(state.test("Maharastra") && state.test("Maharashtra"));
  assert.equal(
    new Destination({ state: "Maharastra" }).toJSON().state,
    "Maharashtra",
  );
  await fetch(base + "?tab=experiences&page=1");
  assert.ok(filter.significance.test("Historical"));
  assert.ok(!filter.significance.test("Natural"));
  const id = "abcd1234567890abcdef1234";
  await fetch(base + "?tab=saved&ids=invalid," + id + "&page=1");
  assert.deepEqual(filter._id.$in, [id]);
  await fetch(base + "?ids=&page=1");
  assert.deepEqual(filter._id.$in, []);
});

test("support form validates requests, sends to the configured inbox and checks SMTP acceptance", async (t) => {
  const base = await start(t, require("../routes/contact"));
  const env = {
    EMAIL_USER: "sender@example.org",
    EMAIL_PASS: "example",
    EMAIL_SERVICE: "gmail",
    CONTACT_EMAIL: "inbox@example.org",
  };
  const old = {};
  for (const key of Object.keys(env)) old[key] = process.env[key];
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  let sent,
    accepted = [];
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (mail) => {
      sent = mail;
      return { accepted };
    },
  }));
  const post = (body) =>
    fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const body = {
    name: "Guest",
    email: "guest@example.org",
    subject: "Travel dates",
    message: "Can I update my dates?",
  };
  assert.equal((await post({ ...body, email: "invalid" })).status, 400);
  assert.equal(sent, undefined);
  assert.equal((await post(body)).status, 502);
  accepted = [env.CONTACT_EMAIL];
  assert.deepEqual(await (await post(body)).json(), { sent: true });
  assert.equal(sent.to, env.CONTACT_EMAIL);
  assert.equal(sent.replyTo, body.email);
  assert.ok(sent.text.includes(body.message));
  process.env.CONTACT_EMAIL = "invalid";
  assert.equal((await post(body)).status, 503);
});
