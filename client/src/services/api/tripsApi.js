import apiClient from "./client";

export const tripsApi = {
  manageEditors: (id, enabled) =>
    apiClient.put("/collaboration/manage/" + id, { enabled }),
  getEditorTrip: (token) => apiClient.get("/collaboration/" + token),
  saveEditorTrip: (token, data) =>
    apiClient.put("/collaboration/" + token, data),
  getAll: (params = { page: 1, limit: 20 }) =>
    apiClient.get("/trips", { params }),
  getById: (id) => apiClient.get(`/trips/${id}`),
  create: (data) => apiClient.post("/trips", data),
  update: (id, data) => apiClient.put(`/trips/${id}`, data),
  delete: (id) => apiClient.delete(`/trips/${id}`),
  generateShareLink: (id) => apiClient.post(`/trips/${id}/share`),
  toggleSharing: (id, enabled) =>
    apiClient.put(`/trips/${id}/share-toggle`, { enabled }),
  getSharedTrip: (token) => apiClient.get(`/trips/share/${token}`),
};
