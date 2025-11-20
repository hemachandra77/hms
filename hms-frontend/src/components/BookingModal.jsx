// src/components/BookingModal.jsx
import React from "react";
import "./BookingModal.css"; // <-- Add this CSS file (included below)

export default function BookingModal({ open, onClose, title, message, details }) {
  if (!open) return null;

  return (
    <div className="bm-overlay" onMouseDown={onClose}>
      <div className="bm-modal" onMouseDown={(e) => e.stopPropagation()}>
        <header className="bm-header">
          <h2>{title || "Booking Successful"}</h2>
          <button className="bm-close" onClick={onClose}>✕</button>
        </header>

        <div className="bm-body">
          <p className="bm-message">{message}</p>

          {details && (
            <div className="bm-details">
              <div className="bm-row">
                <span className="bm-label">Patient:</span>
                <span className="bm-value">{details.patient}</span>
              </div>
              <div className="bm-row">
                <span className="bm-label">Doctor:</span>
                <span className="bm-value">{details.doctor}</span>
              </div>
              <div className="bm-row">
                <span className="bm-label">Time:</span>
                <span className="bm-value">{details.time}</span>
              </div>
              {details.reason && (
                <div className="bm-row">
                  <span className="bm-label">Reason:</span>
                  <span className="bm-value">{details.reason}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="bm-footer">
          <button className="bm-btn" onClick={onClose}>Close</button>
        </footer>
      </div>
    </div>
  );
}
