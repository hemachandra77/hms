# hms_app/views.py — Groq AI Enabled Chat + Booking Endpoints
import logging
from datetime import datetime
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import viewsets
from groq import Groq

from .models import Patient, Doctor, Appointment
from .serializers import PatientSerializer, DoctorSerializer, AppointmentSerializer

logger = logging.getLogger(__name__)

# ------------------------------------------------------------
# CRUD ViewSets
# ------------------------------------------------------------
class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer

class DoctorViewSet(viewsets.ModelViewSet):
    queryset = Doctor.objects.all()
    serializer_class = DoctorSerializer

class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer

# ------------------------------------------------------------
# GROQ Client
# ------------------------------------------------------------
def get_groq_client():
    api_key = getattr(settings, "GROQ_API_KEY", None)
    if not api_key:
        raise RuntimeError("GROQ_API_KEY missing in settings.py/.env")
    return Groq(api_key=api_key)

# ------------------------------------------------------------
# Slots API
# ------------------------------------------------------------
@api_view(['GET'])
def slots(request):
    date_param = request.GET.get('date')
    try:
        date_str = date_param if date_param else datetime.utcnow().date().isoformat()
        date_obj = datetime.fromisoformat(date_str)
    except:
        return Response({"error": "Invalid date format. Use YYYY-MM-DD"}, status=400)

    base_slots = ["09:00","09:30","10:00","10:30","11:00","15:30","16:00","16:30","17:00"]
    output = []

    for doc in Doctor.objects.all():
        entry = {
            "doctor_id": doc.id,
            "doctor_name": str(doc),
            "specialization": doc.specialization,
            "slots": []
        }

        for t in base_slots:
            time_obj = datetime.strptime(t, "%H:%M").time()
            is_booked = Appointment.objects.filter(
                doctor=doc,
                scheduled_time__date=date_obj.date(),
                scheduled_time__time=time_obj
            ).exists()
            entry["slots"].append({
                "time": f"{date_str} {t}",
                "status": "booked" if is_booked else "available"
            })

        output.append(entry)

    return Response(output)

# ------------------------------------------------------------
# Patient Helper
# ------------------------------------------------------------
def _create_or_get_patient(first_name, last_name, phone=None, dob=None, notes=""):
    first_name = first_name.strip()
    last_name = last_name.strip() if last_name else ""

    patient = Patient.objects.filter(first_name__iexact=first_name, last_name__iexact=last_name).first()
    if patient:
        if phone and not patient.phone:
            patient.phone = phone
            patient.save()
        return patient

    new_patient = Patient(first_name=first_name, last_name=last_name, phone=phone or "", notes=notes)
    if dob:
        try:
            new_patient.dob = dob
        except:
            pass
    new_patient.save()
    return new_patient

# ------------------------------------------------------------
# Manual Booking API
# ------------------------------------------------------------
@api_view(['POST'])
def book(request):
    data = request.data

    try:
        doctor_id = int(data.get("doctor_id"))
        scheduled_time_str = data.get("scheduled_time")
        patient_first = data.get("patient_first", "").strip()
        patient_last = data.get("patient_last", "").strip()
        reason = data.get("reason", "")
        phone = data.get("phone", "")
    except:
        return Response({"error": "Invalid payload"}, status=400)

    if not (doctor_id and patient_first and scheduled_time_str):
        return Response({"error": "Missing required fields"}, status=400)

    try:
        scheduled_time = datetime.fromisoformat(scheduled_time_str.replace(" ", "T"))
    except:
        return Response({"error": "Invalid date format. Use YYYY-MM-DD HH:MM"}, status=400)

    try:
        doctor = Doctor.objects.get(id=doctor_id)
    except Doctor.DoesNotExist:
        return Response({"error": "Doctor not found"}, status=404)

    if Appointment.objects.filter(doctor=doctor, scheduled_time=scheduled_time).exists():
        return Response({"error": "Slot already booked"}, status=409)

    patient = _create_or_get_patient(patient_first, patient_last, phone=phone)

    appt = Appointment.objects.create(
        patient=patient,
        doctor=doctor,
        scheduled_time=scheduled_time,
        reason=reason,
    )

    return Response({"success": True, "appointment_id": appt.id, "scheduled_time": scheduled_time_str})

# ------------------------------------------------------------
# Chatbot API — Groq
# ------------------------------------------------------------
@api_view(['POST'])
def chat_api(request):
    msg = request.data.get("message", "").strip()
    if not msg:
        return Response({"reply": "Please send a message."})

    # BOOK Command
    if msg.upper().startswith("BOOK"):
        try:
            payload = msg.split(" ", 1)[1]
            parts = [p.strip() for p in payload.split("|")]

            if len(parts) < 4:
                return Response({"reply": "Format: BOOK doctor_id|first|last|YYYY-MM-DD HH:MM|reason|phone"})

            doctor_id = int(parts[0])
            patient_first = parts[1]
            patient_last = parts[2]
            scheduled_time = parts[3]
            reason = parts[4] if len(parts) > 4 else ""
            phone = parts[5] if len(parts) > 5 else ""

            scheduled_dt = datetime.fromisoformat(scheduled_time.replace(" ", "T"))
            doctor = Doctor.objects.get(id=doctor_id)

            if Appointment.objects.filter(doctor=doctor, scheduled_time=scheduled_dt).exists():
                return Response({"reply": "Slot already booked."})

            patient = _create_or_get_patient(patient_first, patient_last, phone)
            appt = Appointment.objects.create(
                patient=patient,
                doctor=doctor,
                scheduled_time=scheduled_dt,
                reason=reason
            )

            return Response({
                "reply": f"Appointment booked successfully for {patient_first} {patient_last} with {doctor} at {scheduled_time}",
                "booked": True,
                "details": {
                    "appointment_id": appt.id,
                    "doctor": str(doctor),
                    "patient": f"{patient_first} {patient_last}",
                    "time": scheduled_time,
                    "reason": reason,
                    "phone": phone,
                }
            })

        except Exception as e:
            logger.exception("BOOK command failed")
            return Response({"reply": f"Booking failed: {str(e)}"})

    # ----------------------------------------------------------------
    # GROQ Chat Response
    # ----------------------------------------------------------------
    try:
        client = get_groq_client()

        system_prompt = (
            "You are a helpful hospital assistant. Answer questions about doctors, "
            "appointments, services, and basic health guidance. NEVER provide medical "
            "diagnosis or suggest medicines. Always recommend consulting a doctor."
        )

        chat_completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": msg},
            ],
            temperature=0.3,
        )

        # --- Robust extraction for all Groq response shapes ---
        choice = chat_completion.choices[0]
        msg_obj = (
            getattr(choice, "message", None)
            or getattr(choice, "delta", None)
            or choice
        )

        # Try common Groq fields
        bot_reply = (
            getattr(msg_obj, "content", None)
            or getattr(msg_obj, "text", None)
        )

        # If content is dict-like
        if bot_reply is None and isinstance(msg_obj, dict):
            bot_reply = msg_obj.get("content") or msg_obj.get("text")

        # If content is list
        if isinstance(bot_reply, list) and bot_reply:
            first = bot_reply[0]
            if isinstance(first, dict) and "text" in first:
                bot_reply = first["text"]
            elif isinstance(first, str):
                bot_reply = first
            else:
                bot_reply = str(first)

        # If content is dict
        if isinstance(bot_reply, dict):
            bot_reply = bot_reply.get("text") or bot_reply.get("content") or str(bot_reply)

        if not bot_reply:
            bot_reply = str(chat_completion)
        # --- end extraction ---

    except Exception as e:
        logger.exception("Groq API Error")
        return Response({"error": f"Groq AI error: {str(e)}"}, status=500)

    return Response({"reply": bot_reply})
