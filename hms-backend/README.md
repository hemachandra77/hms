# HMS Backend (Django)

## Setup

1. Create virtualenv:
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\\Scripts\\activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and set your OPENAI_API_KEY and DJANGO_SECRET_KEY.

3. Run migrations and start server:
   ```bash
   python manage.py migrate
   python manage.py createsuperuser  # optional
   python manage.py runserver
   ```

4. The API base is at `http://localhost:8000/api/`. Chat endpoint: `POST /api/chat/` with JSON `{ "message": "..." }`.

## Notes
- This project uses `python-dotenv` to load environment variables.
- For production, configure a secure database and proper secret management.
