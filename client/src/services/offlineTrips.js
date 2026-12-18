import { draftId } from "./planner.js";

const storageKey = (owner) => "packgo:offline:v1:" + owner;
export function readCopies(owner) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(owner)));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
export function writeCopy(owner, copy) {
  const list = readCopies(owner);
  localStorage.setItem(
    storageKey(owner),
    JSON.stringify([copy, ...list.filter((x) => x.key !== copy.key)]),
  );
}
export function removeCopy(owner, key) {
  localStorage.setItem(
    storageKey(owner),
    JSON.stringify(readCopies(owner).filter((x) => x.key !== key)),
  );
}
export function previousCopy(owner, trip) {
  return readCopies(owner).find((copy) =>
    trip._id
      ? copy.remote === trip._id
      : trip.localKey && !copy.remote && copy.key === trip.localKey,
  );
}
export function makeCopy(trip, key = trip._id || trip.localKey || draftId()) {
  const {
    destination,
    destinationCity,
    startDate,
    endDate,
    planning,
    budget,
    activities,
    description,
  } = trip;
  // Keep the local copy independent of account credentials, sharing links and booking references.
  return {
    key,
    remote: trip._id,
    revision: trip.__v,
    savedAt: Date.now(),
    dirty: false,
    trip: {
      destination,
      destinationCity,
      startDate,
      endDate,
      planning,
      budget,
      activities,
      description,
    },
  };
}
export function syncFields(copy) {
  const { planning, description, activities } = copy.trip;
  return {
    planning,
    description,
    revision: copy.revision,
    activities: activities.map((stop) => {
      const item = { ...stop };
      if (!/^[a-f0-9]{24}$/.test(item._id)) delete item._id;
      return item;
    }),
  };
}
