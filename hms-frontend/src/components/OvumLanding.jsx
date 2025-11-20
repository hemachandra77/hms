// src/components/OvumLanding.jsx
import React from "react";
import { bookSlot } from "../services/api"; // uses your existing api service
import "./OvumLanding.css";

export default function OvumLanding({
  heroImage = "/images/doctor-hero.jpg", // put image in public/images/
}) {
  async function handleSubmit(e) {
    e.preventDefault();
    const form = {
      name: e.target.name.value.trim(),
      email: e.target.email.value.trim(),
      phone: e.target.phone.value.trim(),
    };
    if (!form.name || !form.phone) {
      alert("Please enter name and phone.");
      return;
    }

    // Attempt to book a simple "contact request" appointment via your existing API.
    // This is a lightweight example: it creates a patient request using your bookSlot endpoint.
    // We choose doctor_id=1 and a placeholder time — adjust as you like or expose doctor/time pickers.
    try {
      const payload = {
        doctor_id: 1,
        patient_first: form.name.split(" ")[0] || form.name,
        patient_last: form.name.split(" ").slice(1).join(" ") || "",
        scheduled_time: new Date().toISOString().slice(0, 10) + " 09:00",
        reason: `Contact request (website form) — ${form.email || "no-email"}`,
        phone: form.phone,
      };
      const res = await bookSlot(payload);
      if (res?.success) {
        alert("Thanks — we received your request. Our team will contact you soon.");
        e.target.reset();
      } else {
        alert("Request failed: " + (res?.error || JSON.stringify(res)));
      }
    } catch (err) {
      console.error("booking error", err);
      alert("Network error while sending request.");
    }
  }

  const services = [
    { title: "Normal Delivery, C-Section, & Painless delivery", icon: "🤰" },
    { title: "High-risk Pregnancy (Maternal Fetal Medicine)", icon: "🧪" },
    { title: "Pre & Post-Natal Fitness and Nutrition Sessions", icon: "🍎" },
    { title: "Lactation Support", icon: "🍼" },
    { title: "Neonatal Care", icon: "👶" },
  ];

  const stats = [
    { n: "16,000+", label: "Deliveries" },
    { n: "99%", label: "Neonatal Survival Rate" },
    { n: "370,000+", label: "Outpatient Visits" },
    { n: "6,000+", label: "NICU Admission" },
  ];

  const testimonials = [
    { name: "Babu S", text: "We recently welcomed our baby at Ovum Hospital, and we are extremely satisfied..." },
    { name: "Chandra Varna", text: "We had a good experience with Doctors for my wife's pregnancy check ups and delivery..." },
    { name: "Muqtiar Ahammad", text: "We were welcomed with warmth and received exceptional care..." },
    { name: "Kishor kumar", text: "We had a great experience at Ovum Hospital for the delivery of our baby girl..." },
  ];

  return (
    <div className="ovum-landing">
      <header className="ovum-header">
        <div className="ovum-logo">ovum</div>
        <div className="ovum-contact">📞 +91 77955 49696</div>
      </header>

      <section className="hero">
        <div className="hero-left">
          <img src={heroImage} alt="Doctor" className="hero-image" />
        </div>

        <div className="hero-right">
          <h1>Best Maternity and Gynaecology Health Care</h1>
          <p className="hero-sub">Book Your Appointment With Our Experts</p>

          <form className="booking-form" onSubmit={handleSubmit}>
            <input name="name" placeholder="Your Name" />
            <input name="email" placeholder="Your Email" type="email" />
            <input name="phone" placeholder="Phone Number" />
            <label className="privacy-note">*Your privacy is our priority, your details are never shared with anyone.</label>
            <button type="submit" className="cta">Book a Consultation Now</button>
          </form>
        </div>
      </section>

      <section className="stats">
        {stats.map((s, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-num">{s.n}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </section>

      <section className="services">
        <div className="services-inner">
          {services.map((s, i) => (
            <div className="service" key={i}>
              <div className="service-icon">{s.icon}</div>
              <div className="service-title">{s.title}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="why">
        <h2>Why Choose Ovum Hospital</h2>
        <p>
          We offer the top amenities and services. Our doctors treat every patient with the utmost love and care,
          regardless of the different needs of the patient. Our mission statement is to raise awareness of new mothers
          and babies, while maintaining high standards using advanced technology treatments.
        </p>
        <div className="facility-grid">
          <div>6 Branches & 1 Clinic in Bangalore</div>
          <div>Highly trained Gynaecologist and Nurses</div>
          <div>Ambulances Equipped with Ventilators</div>
          <div>16000+ Healthy babies delivered</div>
          <div>24x7 Diagnostic and Pharmacy</div>
        </div>
      </section>

      <section className="testimonials">
        <h3>This could be your story</h3>
        <div className="test-list">
          {testimonials.map((t, i) => (
            <blockquote key={i} className="test-item">
              <p>{t.text}</p>
              <cite>— {t.name}</cite>
            </blockquote>
          ))}
        </div>
      </section>

      <footer className="ovum-footer">
        <div>Ovum Hospitals - Footer Logo</div>
        <div className="branch-list">Banashankari | Bhattarahalli | Budigere Cross | Hennur Road | Hoskote | HSR Layout | Kalyan Nagar</div>
        <div>Copyright © Ovum Hospitals (A Unit of Neonatal Care & Research Institute Pvt Ltd), All rights reserved</div>
      </footer>
    </div>
  );
}
