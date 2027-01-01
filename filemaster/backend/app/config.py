import os, secrets

SECRET = os.getenv("SECRET_KEY", secrets.token_hex(32)).encode()
ADMIN = os.getenv("ADMIN_EMAIL", "mrgarderreddragon@gmail.com").lower()
MAX_FILE, MAX_FILES, TTL = 10 * 1024 * 1024, 20, 30 * 60
BIG, QUOTA = 50 * 1024 * 1024, 300 * 1024 * 1024
