import API_BASE_URL from "../config/api.js";

const API_URL = `${API_BASE_URL}/api/authorities`;

async function apiRequest(endpoint, method = "GET", data) {
  const options = {
    method,
    credentials: "include",
  };

  if (data !== undefined) {
    options.headers = {
      "Content-Type": "application/json",
    };
    options.body = JSON.stringify(data);
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    options
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || `Request failed (${response.status})`
    );
  }

  return result;
}

export function getLocations() {
  return apiRequest("/locations");
}

export function addLocation(data) {
  return apiRequest("/locations", "POST", data);
}

export function updateLocation(id, data) {
  return apiRequest(`/locations/${id}`, "PUT", data);
}

export function deleteLocation(id) {
  return apiRequest(`/locations/${id}`, "DELETE");
}

export function submitFeedback(data) {
  return apiRequest("/feedback", "POST", data);
}

export function getFeedback() {
  return apiRequest("/feedback");
}

export function updateFeedbackStatus(id, status) {
  return apiRequest(
    `/feedback/${id}/status`,
    "PUT",
    { status }
  );
}