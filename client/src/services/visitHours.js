// Standard visitor hours reviewed 17 Dec 2026. Keep separate places with identical names distinct.
const incredible = "https://www.incredibleindia.gov.in/en/";
const rajasthan =
  "https://obms-tourist.rajasthan.gov.in/ticket-booking-archaeology";
const asi = "https://eticket.webfront.in/asi/";
const entries = new Map();
function add(path, name, hours, options = {}) {
  const city = path.split("/")[1].replaceAll("-", " ");
  const ranges = hours ? hours.split(",").map((range) => range.split("-")) : [];
  const key = (city + "|" + name).toLowerCase();
  entries.set(key, {
    ranges,
    label: ranges.map((slot) => slot.join("–")).join(" / "),
    source: incredible + path,
    ...options,
  });
}
add("rajasthan/jaipur/hawa-mahal", "Hawa Mahal", "09:00-16:30", {
  tickets: rajasthan,
});
add("rajasthan/jaipur/jantar-mantar", "Jantar Mantar", "09:00-17:00", {
  tickets: rajasthan,
});
add(
  "rajasthan/jaipur/albert-hall-museum",
  "Albert Hall Museum",
  "09:00-17:00,19:00-21:30",
  { tickets: rajasthan },
);
add("rajasthan/jaipur/amber-fort", "Amber Fort", "09:00-18:00", {
  tickets: rajasthan,
});
add("rajasthan/jaipur/nahargarh-fort", "Nahargarh Fort", "10:00-17:30", {
  tickets: rajasthan,
});
add("rajasthan/jaipur/jaigarh-fort", "Jaigarh Fort", "09:30-17:00");
add("rajasthan/jaipur/jal-mahal", "Jal Mahal", "06:00-18:00", {
  label: "Lakeside view 06:00–18:00",
});
add("rajasthan/udaipur/city-palace", "City Palace", "09:30-17:30");
add("uttar-pradesh/agra/agra-fort", "Agra Fort", "06:00-18:00", {
  tickets: asi,
});
add("uttar-pradesh/agra/taj-mahal", "Taj Mahal", null, {
  source: "https://tajmahal.gov.in/faqs.aspx",
  label: "30 min before sunrise to 30 min before sunset",
  closed: "Friday",
  tickets: asi,
});
add("maharashtra/mumbai/elephanta-caves", "Elephanta Caves", "09:00-17:30");
add("telangana/hyderabad/golconda-fort", "Golconda Fort", "09:00-17:00");
add(
  "telangana/hyderabad/salar-jung-museum",
  "Salar Jung Museum",
  "10:00-17:00",
);
add(
  "west-bengal/kolkata/victoria-memorial",
  "Victoria Memorial",
  "10:00-17:00",
);
add("delhi/delhi/akshardham-temple", "Akshardham Temple", "09:30-18:30", {
  closed: "Monday",
});
add(
  "delhi/delhi/national-science-centre",
  "National Science Centre",
  "09:00-18:00",
);
add("delhi/delhi/lotus-temple", "Lotus Temple", "09:30-17:30", {
  label: "09:30–17:30 in winter, until 19:00 in summer",
});
add("delhi/delhi/qutub-minar", "Qutub Minar", null, {
  label: "Sunrise to sunset",
});
add("delhi/delhi/humayuns-tomb", "Humayun's Tomb", null, {
  label: "Sunrise to sunset",
});
add("delhi/delhi/red-fort", "Red Fort", null, {
  label: "Sunrise to sunset",
  tickets: asi,
  source: "https://asi.nic.in/admin/whatsnew/download/524",
});
export function visitHours(place) {
  const city = place.city || place.location?.split(",")[0] || "";
  return entries.get((city.trim() + "|" + place.name).toLowerCase());
}
export function nextSlot(place, start, duration) {
  const ranges = visitHours(place)?.ranges;
  if (!ranges?.length) return start;
  for (const [from, until] of ranges) {
    const candidate = Math.max(start, parse(from));
    if (candidate + duration <= parse(until)) return candidate;
  }
  return null;
}
function parse(value) {
  const [h, m] = value.split(":");
  return Number(h) * 60 + Number(m);
}
