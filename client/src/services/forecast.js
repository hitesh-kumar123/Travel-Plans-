// Pick the interval nearest local noon for each of the next five dates.
export function dailyForecast(intervals = [], offsetSeconds = 0) {
  const days = new Map();
  for (const item of intervals) {
    if (!Number.isFinite(item.temperature)) continue;
    const utc = item.timestamp
      ? item.timestamp * 1000
      : Date.parse(item.date?.replace(" ", "T") + "Z");
    if (!Number.isFinite(utc)) continue;
    const local = new Date(utc + offsetSeconds * 1000);
    const date = local.toISOString().slice(0, 10);
    const distance = Math.abs(
      local.getUTCHours() * 60 + local.getUTCMinutes() - 720,
    );
    if (!days.has(date) || distance < days.get(date).distance) {
      days.set(date, {
        ...item,
        distance,
        label: local.toLocaleString("en-IN", {
          timeZone: "UTC",
          weekday: "short",
          hour: "numeric",
          minute: "2-digit",
        }),
      });
    }
  }
  return Array.from(days.values()).slice(0, 5);
}
