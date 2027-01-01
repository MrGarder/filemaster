import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .config import ADMIN
from .db import db
from .routes import auth, files, tickets
from .security import hashed

@asynccontextmanager
async def lifespan(app):
    db.users.create_index("email", unique=True)
    pw = os.getenv("ADMIN_PASSWORD", "")
    if len(pw) >= 8:
        db.users.update_one({"email": ADMIN}, {"$set": {"password": hashed(pw)}, "$setOnInsert": {"name": "Администратор"}}, upsert=True)
    yield

app = FastAPI(lifespan=lifespan)
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health(): return {"status": "ok"}

for module in (auth, files, tickets):
    app.include_router(module.api, prefix="/api")

static = Path(__file__).resolve().parents[2] / "out"
if static.exists(): app.mount("/", StaticFiles(directory=static, html=True))
