import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      error.userMessage = "The request timed out.";
    } else if (!error.response) {
      error.userMessage = "Cannot reach the backend. Check that it is running.";
    }
    return Promise.reject(error);
  },
);

export function apiError(error, fallback = "Unexpected API failure") {
  return (
    error?.userMessage ||
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    fallback
  );
}

export async function getEvents() {
  const { data } = await api.get("/api/events");
  return data.data;
}

export async function getEvent(eventId) {
  const { data } = await api.get(`/api/events/${eventId}`);
  return data.data;
}

export async function getEventSeats(eventId) {
  const { data } = await api.get(`/api/events/${eventId}/seats`);
  return data.data;
}

export async function createReservation({ userId, eventSeatId, idempotencyKey }) {
  return api.post(
    "/api/reservations",
    { userId, eventSeatId },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
}

export async function confirmReservation(reservationId, userId) {
  return api.post(`/api/reservations/${reservationId}/confirm`, { userId });
}

export async function cancelReservation(reservationId, userId) {
  return api.post(`/api/reservations/${reservationId}/cancel`, { userId });
}

export async function getHealth() {
  const [live, ready] = await Promise.all([
    api.get("/health/live").catch((error) => ({ data: error.response?.data || null })),
    api.get("/health/ready").catch((error) => ({ data: error.response?.data || null })),
  ]);
  return { live: live.data, ready: ready.data };
}

export async function getMetrics() {
  const { data } = await api.get("/metrics", {
    responseType: "text",
  });
  return data;
}
