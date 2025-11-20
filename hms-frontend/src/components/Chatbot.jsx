// src/components/Chatbot.jsx
import React, { useState, useRef, useEffect } from "react";
import { sendChatMessage, listSlots, listSlotsForDate, bookSlot } from "../services/api";
import BookingModal from "./BookingModal";
import "./Chatbot.css"; // optional small tweaks (provided below)

function QuickBookingForm({ open, onClose, doctor, time, onBooked }) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setFirst("");
      setLast("");
      setPhone("");
      setReason("");
    }
  }, [open]);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    if (!first.trim()) return alert("Enter patient first name");
    setLoading(true);
    try {
      const payload = {
        doctor_id: doctor.doctor_id,
        patient_first: first.trim(),
        patient_last: last.trim(),
        scheduled_time: time,
        reason: reason.trim(),
        phone: phone.trim(),
      };
      const res = await bookSlot(payload);
      setLoading(false);
      if (res && res.success) {
        onBooked({
          patient: `${payload.patient_first} ${payload.patient_last}`.trim(),
          doctor: doctor.doctor_name,
          time,
          reason: payload.reason,
          phone: payload.phone,
        });
        onClose();
      } else {
        const err = res?.error || JSON.stringify(res);
        alert("Booking failed: " + err);
      }
    } catch (err) {
      setLoading(false);
      alert("Booking network error: " + (err.message || err));
    }
  }
  return (
    <div className="bm-overlay" onMouseDown={onClose}>
      <div className="bm-modal wide" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="quick-book-title">
        <header className="bm-header">
          <div>
            <h3 id="quick-book-title">Quick Book — {doctor?.doctor_name || `Dr. ${doctor?.first_name || ''} ${doctor?.last_name || ''}`}</h3>
            <div className="muted small">{doctor?.specialization || 'General'}</div>
          </div>
          <button className="bm-close" onClick={onClose} aria-label="Close booking">✕</button>
        </header>

        <form className="bm-body" onSubmit={submit}>
          <div className="form-grid">
            <div className="form-row">
              <label className="form-label">First name *</label>
              <input className="input" placeholder="First name" value={first} onChange={(e) => setFirst(e.target.value)} required aria-required="true" />
            </div>

            <div className="form-row">
              <label className="form-label">Last name</label>
              <input className="input" placeholder="Last name" value={last} onChange={(e) => setLast(e.target.value)} />
            </div>

            <div className="form-row">
              <label className="form-label">Phone</label>
              <input className="input" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" />
            </div>

            <div className="form-row">
              <label className="form-label">Reason</label>
              <input className="input" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ marginBottom: 6 }}><strong>Scheduled time</strong></div>
            <div className="time-box">{time}</div>
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary" disabled={loading}>{loading ? "Booking..." : "Confirm Booking"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Chatbot({ onBookedNavigate }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { id: 1, sender: "bot", text: "Hi — I can help with doctors, appointments and general guidance." },
  ]);
  const [availableDoctors, setAvailableDoctors] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmData, setConfirmData] = useState(null);
  const [quickForm, setQuickForm] = useState({ open: false, doctor: null, time: null });

  const boxRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    loadSlots();
    pollRef.current = setInterval(() => loadSlots(), 10000);
    return () => clearInterval(pollRef.current);
  }, []);

  async function loadSlots(date) {
    setLoadingSlots(true);
    try {
      const s = date ? await listSlotsForDate(date) : await listSlots();
      setSlots(Array.isArray(s) ? s : (s?.slots || []));
    } catch (e) {
      console.error("loadSlots", e);
    } finally {
      setLoadingSlots(false);
    }
  }

  async function showAllDoctors() {
    // Show doctors based on slots (only those with available slots)
    const loadingMsg = { id: Date.now() + 11, sender: "bot", text: "Fetching available doctors…" };
    setMessages((prev) => [...prev, loadingMsg]);
    try {
      const data = await listSlots();
      const list = Array.isArray(data) ? data : (data?.slots || []);
      const available = (list || []).filter((d) => (d.slots || []).some((s) => s.status === "available"));
      if (!available || available.length === 0) {
        setMessages((prev) => [...prev, { id: Date.now() + 12, sender: "bot", text: "No available doctors at the moment." }]);
        return;
      }
      const lines = available.map((d) => {
        const times = (d.slots || []).filter(s => s.status === "available").slice(0,3).map(s => s.time).join(", ");
        const name = d.doctor_name || (`Dr. ${d.first_name || ''} ${d.last_name || ''}`).trim();
        const spec = d.specialization || "General";
        return `#${d.doctor_id} — ${name} — ${spec} — Next: ${times}`;
      });
      const text = `Available doctors:\n${lines.join("\n")}`;
      setAvailableDoctors(available);
      setMessages((prev) => [...prev, { id: Date.now() + 13, sender: "bot", text }]);
    } catch (err) {
      setMessages((prev) => [...prev, { id: Date.now() + 14, sender: "bot", text: `Error fetching available doctors: ${err.message || err}` }]);
    }
  }

  async function onSend() {
    const text = input.trim();
    if (!text) return;
    const userMsg = { id: Date.now() + 1, sender: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    try {
      const data = await sendChatMessage(text);
      const reply = data?.reply ?? (data?.error ? `Error: ${data.error}` : "No reply.");
      setMessages((prev) => [...prev, { id: Date.now() + 2, sender: "bot", text: reply }]);
      // If the chat API indicates a booking was made, show confirmation and refresh slots
      if (data?.booked) {
        const details = data.details || null;
        if (details) {
          setConfirmData(details);
          setConfirmOpen(true);
          setMessages((prev) => [...prev, { id: Date.now() + 4, sender: "bot", text: `✅ Appointment booked for ${details.patient} with ${details.doctor} at ${details.time}` }]);
          try { 
            onBookedNavigate && onBookedNavigate(details.time);
            // Emit a global event as a fallback so parent/container can react even
            // if the prop wasn't provided (helps when Chatbot is mounted standalone).
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('hms:booked', { detail: { time: details.time } }));
            }
          } catch (e) { }
        }
        // If booking details contain a date, refresh slots for that date so booked slot is no longer shown
        if (details && details.time) {
          const dateOnly = (details.time || "").split(" ")[0];
          if (dateOnly) await loadSlots(dateOnly);
          else loadSlots();
        } else {
          loadSlots();
        }
      } else if ((reply || "").toLowerCase().includes("book")) {
        // still refresh slots if reply mentions booking
        loadSlots();
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.message || "Network error";
      setMessages((prev) => [...prev, { id: Date.now() + 3, sender: "bot", text: `Network: ${msg}` }]);
    }
  }

  // --- Symptom-based recommendation ---
  // A richer map with synonyms for both symptom detection and specialty name matching.
  const RECOMMEND_MAP = [
    { name: 'Cardiology', symptoms: ['chest', 'chest pain', 'palpit', 'heart', 'cardio', 'shortness of breath', 'palpitation'], keywords: ['cardio', 'cardiology', 'cardiac', 'heart'] },
    { name: 'Pediatrics', symptoms: ['child', 'baby', 'infant', 'kid', 'fever in child', 'pediatric', 'childhood'], keywords: ['pediatrics', 'pediatric', 'children', 'paediatrics'] },
    { name: 'Internal Medicine', symptoms: ['fever', 'cough', 'cold', 'fatigue', 'weight loss', 'infection', 'general'], keywords: ['internal', 'internal medicine', 'medicine'] },
    { name: 'Orthopedics', symptoms: ['bone', 'fracture', 'joint', 'knee', 'shoulder', 'back pain', 'orthopedic', 'sprain'], keywords: ['orthopedic', 'orthopaedic', 'orthopedics', 'orthopaedics'] },
    { name: 'Neurology', symptoms: ['headache', 'migraine', 'seizure', 'dizziness', 'numbness', 'stroke', 'nerve'], keywords: ['neuro', 'neurology', 'neurologist'] },
    { name: 'Gastroenterology', symptoms: ['stomach', 'abdominal', 'digest', 'liver', 'gastric', 'diarrhea', 'constipation'], keywords: ['gastro', 'gastroenterology', 'gi'] },
    { name: 'Endocrinology', symptoms: ['diabetes', 'thyroid', 'hormone', 'endocrine', 'insulin'], keywords: ['endocrine', 'endocrinology', 'diabetes', 'hormone'] },
    { name: 'Ophthalmology', symptoms: ['eye', 'vision', 'blur', 'blurred', 'double vision', 'red eye', 'eye pain', 'dry eye', 'floaters', 'loss of vision'], keywords: ['ophthalm', 'ophthalmology', 'ophthalmologist', 'optometry', 'optometrist', 'eye'] },
  ];

  function findSpecialtiesFromText(text) {
    if (!text) return [];
    const t = text.toLowerCase();
    const found = new Set();
    for (const bucket of RECOMMEND_MAP) {
      for (const s of bucket.symptoms) {
        if (t.includes(s)) { found.add(bucket); break; }
      }
    }
    return Array.from(found);
  }

  async function recommendDoctors() {
    const text = input.trim();
    if (!text) {
      return alert('Type symptoms in the input box first (e.g. "chest pain", "child fever")');
    }
    const buckets = findSpecialtiesFromText(text);
    if (buckets.length === 0) {
      setMessages((prev) => [...prev, { id: Date.now()+99, sender: 'bot', text: "I couldn't map those symptoms to a specialty. Try different words (e.g. 'chest pain', 'fever in child', 'knee pain')." }]);
      return;
    }

    const specNames = buckets.map(b => b.name);
    setMessages((prev) => [...prev, { id: Date.now()+98, sender: 'bot', text: `Searching for ${specNames.join(', ')} specialists…` }]);
    try {
      const data = await listSlots();
      const list = Array.isArray(data) ? data : (data?.slots || []);

      // First: strong match by specialty keywords
      const matched = [];
      for (const d of list) {
        const specText = (d.specialization || '').toLowerCase();
        for (const bucket of buckets) {
          for (const kw of bucket.keywords) {
            if (kw && specText.includes(kw)) { matched.push(d); break; }
          }
          if (matched.includes(d)) break;
        }
      }

      // If none found, try looser matching: check if doctor's name or specialization contains any symptom token
      if (matched.length === 0) {
        const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        for (const d of list) {
          const hay = `${d.doctor_name || ''} ${(d.specialization || '')}`.toLowerCase();
          for (const tkn of tokens) {
            if (tkn.length < 3) continue;
            if (hay.includes(tkn)) { matched.push(d); break; }
          }
        }
      }

      if (matched.length === 0) {
        setMessages((prev) => [...prev, { id: Date.now()+97, sender: 'bot', text: `No doctors found for ${specNames.join(', ')}.` }]);
        return;
      }
      // de-duplicate
      const uniq = [];
      const seen = new Set();
      for (const m of matched) {
        if (!seen.has(m.doctor_id)) { seen.add(m.doctor_id); uniq.push(m); }
      }
      setAvailableDoctors(uniq);
      // Build a readable list with names + next times to show in chat message
      const lines = uniq.map((d) => {
        const times = (d.slots || []).filter(s => s.status === 'available').slice(0,3).map(s => s.time.split(' ')[1] || s.time).join(', ') || 'no upcoming slots';
        return `#${d.doctor_id} — ${d.doctor_name} — ${d.specialization || 'General'} — Next: ${times}`;
      });
      const msgText = `I found ${uniq.length} doctor(s) for ${specNames.join(', ')}:\n${lines.join('\n')}`;
      setMessages((prev) => [...prev, { id: Date.now()+96, sender: 'bot', text: msgText }]);
    } catch (e) {
      console.error('recommendDoctors', e);
      setMessages((prev) => [...prev, { id: Date.now()+95, sender: 'bot', text: `Error searching doctors: ${e.message || e}` }]);
    }
  }

  function onKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  }

  function openQuickForm(doctor, time) {
    setQuickForm({ open: true, doctor, time });
  }

  function closeQuickForm() {
    setQuickForm({ open: false, doctor: null, time: null });
  }

  function handleBooked(details) {
    setConfirmData(details);
    setConfirmOpen(true);
    setMessages((prev) => [...prev, { id: Date.now() + 4, sender: "bot", text: `✅ Appointment booked for ${details.patient} with ${details.doctor} at ${details.time}` }]);
    // handle booked from quick form: details.time contains scheduled_time string
    if (details && details.time) {
      const dateOnly = (details.time || "").split(" ")[0];
      if (dateOnly) loadSlots(dateOnly);
      else loadSlots();
    } else {
      loadSlots();
    }
    try { 
      onBookedNavigate && onBookedNavigate(details.time);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hms:booked', { detail: { time: details.time } }));
      }
    } catch (e) { }
  }

  return (
    <>
      <div className="app-grid" style={{ gap: 20 }}>
        <section className="chat-panel">
          <div className="chat-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className="avatar">HMS</div>
              <div>
                <h2>Hospital Assistant</h2>
                <div className="muted">Ask about doctors, appointments or type BOOK commands</div>
              </div>
            </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="btn small" onClick={showAllDoctors}>Available Doctors</button>
              </div>
          </div>

            {/* Inline list shown inside chat for the same available doctors (click to quick-book) */}
            {availableDoctors && availableDoctors.length > 0 && (
              <div className="chat-doctors-inline">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong>Available Doctors</strong>
                  <button className="btn small" onClick={() => setAvailableDoctors(null)}>Close</button>
                </div>

                <div className="chat-doctors-grid">
                  {availableDoctors.map((doc) => (
                    <div className="doctor-card small" key={doc.doctor_id} style={{ marginBottom: 8 }}>
                      <div className="doctor-left">
                        <div className="doc-name">{doc.doctor_name}</div>
                        <div className="muted small">{doc.specialization || 'General'}</div>
                      </div>
                      <div className="doctor-right">
                        <div className="slots-wrap">
                          {(doc.slots || []).filter(s => s.status === 'available').slice(0,3).map((s, i) => (
                            <div key={i} className="slot-chip">
                              <div className="slot-time">{(s.time || '').split(' ')[1] || s.time}</div>
                              <button className="btn small" onClick={() => openQuickForm(doc, s.time)}>Book</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          <div ref={boxRef} className="chat-list" style={{ minHeight: 320 }}>
            {messages.map((m) => (
              <div key={m.id} className={`chat-row ${m.sender === "user" ? "from-user" : "from-bot"}`}>
                <div className={`bubble ${m.sender === "user" ? "user" : "bot"}`}>
                  <div className="bubble-text">{m.text}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="chat-input">
            <textarea
              rows={1}
              placeholder="Type a message or BOOK command (e.g. BOOK 1|Rahul|Sharma|2025-11-20 09:00|Checkup|9876543210)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              className="input-area"
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" onClick={recommendDoctors} title="Recommend doctors for typed symptoms">Recommend</button>
              <button className="btn primary" onClick={onSend}>Send</button>
            </div>
          </div>
        </section>

        <aside className="sidebar">
          <div className="sidebar-header">
            <h3>Available Doctors</h3>
            <div className="muted small">Auto-refresh</div>
          </div>

          <div className="doctors-list" style={{ maxHeight: 520, overflow: "auto" }}>
            {loadingSlots && <div className="muted">Loading doctors & slots…</div>}
            {!loadingSlots && slots.length === 0 && <div className="muted">No doctors found.</div>}
            {slots.map((doc) => (
              <div className="doctor-card" key={doc.doctor_id}>
                <div className="doctor-left">
                  <div className="doc-name">{doc.doctor_name}</div>
                  <div className="muted small">{doc.specialization || "General"}</div>
                </div>

                <div className="doctor-right">
                  <div className="slots-wrap">
                    {doc.slots.map((s, i) => (
                      <div key={i} className={`slot-chip ${s.status === "available" ? "open" : "booked"}`}>
                        <div className="slot-time">{s.time}</div>
                        <div className="slot-status">{s.status}</div>
                        {s.status === "available" && (
                          <button className="btn small" onClick={() => openQuickForm(doc, s.time)} disabled={bookingLoading}>
                            {bookingLoading ? "Booking…" : "Book"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <QuickBookingForm
        open={quickForm.open}
        onClose={closeQuickForm}
        doctor={quickForm.doctor || {}}
        time={quickForm.time}
        onBooked={handleBooked}
      />

      <BookingModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Booking confirmed"
        message="Your appointment has been booked successfully."
        details={confirmData}
      />
    </>
  );
}
