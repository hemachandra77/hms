import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
key = os.getenv("GEMINI_API_KEY")
if not key:
    raise SystemExit("GEMINI_API_KEY missing in env")

genai.configure(api_key=key)

print("Listing models and supported methods...")
try:
    for m in genai.list_models():
        name = getattr(m, "name", None) or (m.get("name") if isinstance(m, dict) else str(m))
        supported = getattr(m, "supported_generation_methods", None) \
                    or getattr(m, "supportedMethods", None) \
                    or (m.get("supported_generation_methods") if isinstance(m, dict) else None) \
                    or (m.get("supportedMethods") if isinstance(m, dict) else None)
        print("MODEL:", name, "SUPPORTED:", supported)
except Exception as e:
    print("Error listing models:", e)
