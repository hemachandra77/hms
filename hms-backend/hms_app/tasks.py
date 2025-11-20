# hms_app/tasks.py

import logging
from datetime import datetime, timedelta
from django.utils import timezone
from apscheduler.schedulers.background import BackgroundScheduler
from django_apscheduler.jobstores import DjangoJobStore, register_events
from .models import Appointment
from django.core.mail import send_mail

logger = logging.getLogger(__name__)

def send_reminder_job():
    """
    Runs every 30 minutes:
    - Finds appointments within next 24 hours
    - Sends SMS or email reminder
    """

    now = timezone.now()  # use Django timezone
    cutoff = now + timedelta(hours=24)

    upcoming = Appointment.objects.filter(
        scheduled_time__gte=now,
        scheduled_time__lte=cutoff
    )

    for appt in upcoming:
        patient = appt.patient

        if not patient:
            continue

        # Simulated SMS Notification
        if patient.phone:
            msg = f"[SMS] Reminder: Appointment tomorrow at {appt.scheduled_time}"
            print(msg)
            logger.info(msg)

        # Optional email (enable if EMAIL settings are configured)
        # if patient.email:
        #     send_mail(
        #         subject="Appointment Reminder",
        #         message=f"You have an appointment at {appt.scheduled_time}.",
        #         from_email="clinic@example.com",
        #         recipient_list=[patient.email],
        #         fail_silently=True
        #     )

def start_scheduler():
    """
    Start APScheduler only once (avoids duplicate jobs during Django runserver reload)
    """
    scheduler = BackgroundScheduler()
    scheduler.add_jobstore(DjangoJobStore(), "default")

    # Avoid duplicate job registration
    try:
        scheduler.add_job(
            send_reminder_job,
            "interval",
            minutes=30,
            id="send_reminder_job",
            replace_existing=True
        )
        logger.info("Scheduled: send_reminder_job every 30 minutes.")
    except Exception as e:
        logger.error(f"Error adding scheduler job: {str(e)}")

    register_events(scheduler)
    scheduler.start()
    logger.info("APScheduler started.")
