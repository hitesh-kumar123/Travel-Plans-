import apiClient from "./client";

export const placesApi = {
  search: (data, signal) =>
    apiClient.post("/booking/places/search", data, { signal }),
};
