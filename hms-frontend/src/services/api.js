// src/services/api.js
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

/* ---------------------------------------
   CHAT — Gemini AI Chatbot
---------------------------------------- */
export async function sendChatMessage(message) {
  const res = await api.post("/chat/", { message });
  return res.data;
}

/* ---------------------------------------
   SLOTS — Real-time doctor availability
---------------------------------------- */
export async function listSlots() {
  // optional date: 'YYYY-MM-DD' to request slots for a specific date
  const res = await api.get(`/slots/`);
  return res.data;
}

export async function listSlotsForDate(date) {
  const url = date ? `/slots/?date=${encodeURIComponent(date)}` : `/slots/`;
  const res = await api.get(url);
  return res.data;
}

/* ---------------------------------------
   DOCTORS — list all doctors
---------------------------------------- */
export async function listDoctors() {
  const res = await api.get("/doctors/");
  return res.data;
}

/* ---------------------------------------
   BOOK — Standard booking (via chatbot or UI)
---------------------------------------- */
export async function bookSlot(payload) {
  // payload = { doctor_id, patient_first, patient_last, scheduled_time, reason, phone }
  const res = await api.post("/book/", payload);
  return res.data;
}

/* ---------------------------------------
   Appointment Manager API
---------------------------------------- */
export async function getAppointments() {
  const res = await api.get("/appointments/");
  return res.data;
}

export async function getAppointment(id) {
  const res = await api.get(`/appointments/${id}/`);
  return res.data;
}

export async function createAppointment(payload) {
  // DRF ViewSet create
  const res = await api.post("/appointments/", payload);
  return res.data;
}

export async function updateAppointment(id, payload) {
  const res = await api.put(`/appointments/${id}/`, payload);
  return res.data;
}

export async function cancelAppointment(id) {
  const res = await api.delete(`/appointments/${id}/`);
  return res.data;
}

/* ---------------------------------------
   AI Slot Suggestion
---------------------------------------- */
export async function suggestSlots(payload) {
  // payload = { doctor_id, from, duration_mins, count }
  const res = await api.post("/suggest_slots/", payload);
  return res.data;
}

/* ---------------------------------------
   Natural-language booking API
---------------------------------------- */
export async function nlBook(message) {
  const res = await api.post("/nl_book/", { message });
  return res.data;
}

export default {
  sendChatMessage,
  listSlots,
  listSlotsForDate,
  bookSlot,
  getAppointments,
  getAppointment,
  createAppointment,
  updateAppointment,
  cancelAppointment,
  suggestSlots,
  nlBook,
  listDoctors,
};
