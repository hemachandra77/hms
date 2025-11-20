// src/components/BookingPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { listSlots, listSlotsForDate, bookSlot } from "../services/api";
import BookingModal from "./BookingModal";

export default function BookingPage({ autoOpen = false, selectedDate = null }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const doctorsRef = useRef(null);

  async function loadSlots(date) {
    setLoading(true);
    try {
      const data = date ? await listSlotsForDate(date) : await listSlots();
      // normalize payload: if API returns object with array inside, handle it
      setSlots(Array.isArray(data) ? data : (data?.slots || data || []));
    } catch (e) {
      console.error("loadSlots", e);
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // if parent requested a specific date, request slots for that date
    if (selectedDate) {
      // selectedDate may be full datetime or date-only; extract date portion
      const dateOnly = (selectedDate || "").split(" ")[0];
      loadSlots(dateOnly);
    } else {
      loadSlots();
    }
  }, [selectedDate]);

  // respond to autoOpen: scroll to doctors and highlight
  useEffect(() => {
    if (autoOpen && doctorsRef.current) {
      // scroll into view (smooth)
      doctorsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      // add highlight class briefly
      doctorsRef.current.classList.add("auto-open-highlight");
      const t = setTimeout(() => doctorsRef.current && doctorsRef.current.classList.remove("auto-open-highlight"), 1400);
      return () => clearTimeout(t);
    }
  }, [autoOpen, doctorsRef, slots]);

  async function bookNow(doctor, time) {
    // you probably have a proper booking modal; here we keep simple prompts for now
    const first = prompt("Patient first name", "Rahul");
    if (!first) return;

    const last = prompt("Last name", "Sharma");
    const phone = prompt("Phone", "");
    const reason = prompt("Reason", "Checkup");

    const payload = {
      doctor_id: doctor.doctor_id,
      patient_first: first,
      patient_last: last,
      scheduled_time: time,
      reason,
      phone,
    };

    try {
      const res = await bookSlot(payload);
      if (res?.success) {
        setModalData({
          patient: `${first} ${last}`,
          doctor: doctor.doctor_name,
          time,
          reason,
        });
        setModalOpen(true);
        loadSlots();
      } else {
        alert(res?.error || "Booking failed");
      }
    } catch (e) {
      console.error("bookNow", e);
      alert("Booking error");
    }
  }

  return (
    <>
      <div className="booking-page">
        <h2>📅 Book Appointment</h2>

        {loading && <p>Loading doctors...</p>}

        <div ref={doctorsRef} className="doctors-list-container" style={{ transition: "box-shadow 0.3s ease" }}>
          {!loading && slots.length === 0 && <p>No doctors found.</p>}

          {slots.map((doc) => (
            <div className="doctor-card" key={doc.doctor_id} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0 }}>{doc.doctor_name}</h3>
                  <div className="muted">{doc.specialization}</div>
                </div>
                <div>
                  <button
                    onClick={() => bookNow(doc, doc.slots.find(s => s.status === "available")?.time || doc.slots[0]?.time)}
                    style={{ padding: "8px 12px", borderRadius: 8, background: "#06b6d4", color: "#fff", border: "none", cursor: "pointer" }}
                  >
                    Quick Book
                  </button>
                </div>
              </div>

              <div className="slots-grid" style={{ marginTop: 10 }}>
                {doc.slots.map((s, idx) => (
                  <div key={idx} className={`slot ${s.status === "available" ? "available" : "booked"}`} style={{ padding: 8, borderRadius: 8, marginRight: 8, display: "inline-block", minWidth: 150 }}>
                    <div style={{ fontWeight: 700 }}>{s.time}</div>
                    <div style={{ fontSize: 12, color: "#555" }}>{s.status}</div>
                    {s.status === "available" && (
                      <button onClick={() => bookNow(doc, s.time)} style={{ marginTop: 8, padding: "6px 8px", borderRadius: 6 }}>
                        Book
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <BookingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Appointment Confirmed"
        message="Your appointment has been booked successfully."
        details={modalData}
      />
    </>
  );
}
