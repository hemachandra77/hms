// src/App.jsx
import React, { useState, useEffect } from "react";
import Chatbot from "./components/Chatbot";
import BookingPage from "./components/BookingPage"; // full booking page
import "./App.css";

export default function App() {
  const [tab, setTab] = useState("chat"); // default = Chat open
  const [bookingDate, setBookingDate] = useState(null);
  useEffect(() => {
    _attachGlobalBookedListener(setBookingDate, setTab);
  }, []);

  return (
    <div className="app-container">

      <header className="main-header">
        <h1>🏥 HMS – Smart Hospital Assistant</h1>
        <p className="subtitle">Chat • Book Appointments • Doctor Info</p>

        {/* TOP MENU TABS */}
        <div className="tabs">

          {/* CHAT TAB */}
          <button
            className={tab === "chat" ? "tab active" : "tab"}
            onClick={() => setTab("chat")}
          >
            💬 Chat
          </button>

          {/* BOOKING TAB */}
          <button
            className={tab === "booking" ? "tab active" : "tab"}
            onClick={() => setTab("booking")}
          >
            📅 Book Appointment
          </button>

        </div>
      </header>

      {/* PAGE CONTENT */}
      {tab === "chat" && <Chatbot onBookedNavigate={(date) => { setBookingDate(date || null); setTab("booking"); }} />}
      {/* Listen for global booking events as a fallback when Chatbot is used without the prop */}
      { /* useEffect cannot be used inside JSX; run below */ }
      {tab === "booking" && <BookingPage selectedDate={bookingDate} />}

      <footer className="footer">
        <p>© {new Date().getFullYear()} HMS System • Powered by Gemini AI</p>
      </footer>
    </div>
  );
}

// global listener outside the component render to attach once per SPA load
// We attach here because App is the natural root for navigation.
function _attachGlobalBookedListener(setBookingDate, setTab) {
  if (typeof window === 'undefined' || window.__hmsBookedListenerAttached) return;
  window.__hmsBookedListenerAttached = true;
  window.addEventListener('hms:booked', (ev) => {
    try {
      const t = ev?.detail?.time || null;
      setBookingDate(t || null);
      setTab('booking');
    } catch (e) {
      console.error('hms:booked handler', e);
    }
  });
}

export function AppWithGlobalListener() {
  const [tab, setTab] = useState('chat');
  const [bookingDate, setBookingDate] = useState(null);

  useEffect(() => {
    _attachGlobalBookedListener(setBookingDate, setTab);
  }, []);

  return (
    <AppRootInner tab={tab} setTab={setTab} bookingDate={bookingDate} setBookingDate={setBookingDate} />
  );
}

function AppRootInner({ tab, setTab, bookingDate, setBookingDate }) {
  return (
    <div className="app-container">
      <header className="main-header">
        <h1>🏥 HMS – Smart Hospital Assistant</h1>
        <p className="subtitle">Chat • Book Appointments • Doctor Info</p>

        {/* TOP MENU TABS */}
        <div className="tabs">

          {/* CHAT TAB */}
          <button
            className={tab === "chat" ? "tab active" : "tab"}
            onClick={() => setTab("chat")}
          >
            💬 Chat
          </button>

          {/* BOOKING TAB */}
          <button
            className={tab === "booking" ? "tab active" : "tab"}
            onClick={() => setTab("booking")}
          >
            📅 Book Appointment
          </button>

        </div>
      </header>

      {/* PAGE CONTENT */}
      {tab === "chat" && <Chatbot onBookedNavigate={(date) => { setBookingDate(date || null); setTab("booking"); }} />}
      {tab === "booking" && <BookingPage selectedDate={bookingDate} />}

      <footer className="footer">
        <p>© {new Date().getFullYear()} HMS System • Powered by Gemini AI</p>
      </footer>
    </div>
  );
}
