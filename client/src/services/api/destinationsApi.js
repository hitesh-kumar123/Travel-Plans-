import apiClient from "./client";

export const destinationsApi = {
  catalogue: async (signal) => {
    const key = "packgo:catalogue:v1";
    try {
      const res = await apiClient.get("/destinations", {
        signal,
        timeout: 12000,
      });
      if (!Array.isArray(res.data)) throw new Error("Invalid catalogue");
      try {
        localStorage.setItem(key, JSON.stringify(res.data));
      } catch {
        /* Online use remains available. */
      }
      return res;
    } catch (err) {
      if (!signal?.aborted) {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          if (Array.isArray(data)) return { data, cached: true };
        } catch {
          /* No local copy. */
        }
      }
      throw err;
    }
  },
  getAll: (params = {}, signal) =>
    apiClient.get("/destinations", { params, signal }),
  search: (q) => apiClient.get("/destinations/search", { params: { q } }),
  getById: (id) => apiClient.get(`/destinations/${id}`),
};
