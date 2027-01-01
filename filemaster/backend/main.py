import os, hashlib, hmac, secrets, time
from pathlib import Path
from urllib.parse import quote
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Header, Depends, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from gridfs import GridFS
from pydantic import BaseModel, Field
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

db = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017"))[os.getenv("MONGODB_DB", "filemaster")]
fs = GridFS(db)
SECRET = os.getenv("SECRET_KEY", secrets.token_hex(32)).encode()
ADMIN = os.getenv("ADMIN_EMAIL", "mrgarderreddragon@gmail.com").lower()
MAX_FILE, MAX_FILES, TTL = 10 * 1024 * 1024, 20, 30 * 60
api = APIRouter(prefix="/api")

def digest(pw, salt): return hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), 300_000).hex()
def hashed(pw):
    salt = secrets.token_hex(16)
    return f"{salt}:{digest(pw, salt)}"
def sign(s): return hmac.new(SECRET, s.encode(), "sha256").hexdigest()
def session(u):
    body = f"{u['_id']}.{int(time.time()) + 86400}"
    return {"token": f"{body}.{sign(body)}"}
def current(authorization: str = Header("")):
    try:
        uid, exp, sig = authorization.removeprefix("Bearer ").split(".")
        ok = hmac.compare_digest(sig, sign(f"{uid}.{exp}")) and int(exp) > time.time()
        u = db.users.find_one({"_id": ObjectId(uid)}) if ok else None
    except Exception: u = None
    if not u: raise HTTPException(401, "Войдите в аккаунт")
    return u
def is_admin(u): return u["email"] == ADMIN
def admin(u=Depends(current)):
    if not is_admin(u): raise HTTPException(403, "Нет доступа")
    return u

class Login(BaseModel):
    email: str = Field(pattern=r"^\S+@\S+\.\S+$", max_length=200)
    password: str = Field(min_length=8, max_length=100)
class Register(Login): name: str = Field(min_length=2, max_length=80)
class Text(BaseModel): text: str = Field(min_length=1, max_length=1000)
class Consent(BaseModel): allow: bool

@api.post("/register")
def register(d: Register):
    email = d.email.lower()
    # аккаунт админа создаётся только из ADMIN_PASSWORD, чтобы его никто не занял
    if email == ADMIN: raise HTTPException(409, "Этот email уже занят")
    u = {"name": d.name, "email": email, "password": hashed(d.password)}
    try: db.users.insert_one(u)
    except DuplicateKeyError: raise HTTPException(409, "Этот email уже занят")
    return session(u)
@api.post("/login")
def login(d: Login):
    u = db.users.find_one({"email": d.email.lower()})
    if u:
        salt, h = u["password"].split(":")
        if hmac.compare_digest(h, digest(d.password, salt)): return session(u)
    raise HTTPException(401, "Неверный email или пароль")
@api.get("/me")
def me(u=Depends(current)): return {"name": u["name"], "email": u["email"], "admin": is_admin(u)}
@api.get("/users")
def users(u=Depends(admin)): return [{"name": x["name"], "email": x["email"]} for x in db.users.find()]

def ticket(tid, u):
    t = db.tickets.find_one({"_id": ObjectId(tid)}) if ObjectId.is_valid(tid) else None
    if not t or not (is_admin(u) or t["email"] == u["email"]): raise HTTPException(404, "Не найдено")
    return t
def active(t): return t["access"] == "granted" and t["until"] > time.time()
def note(t, who, text, **changes):
    op = {"$push": {"log": {"who": who, "text": text, "at": int(time.time())}}}
    if changes: op["$set"] = changes
    db.tickets.update_one({"_id": t["_id"]}, op)
def purge(t):
    for f in db.fs.files.find({"ticket": t["_id"]}): fs.delete(f["_id"])
def row(t):
    if t["access"] == "granted" and not active(t):
        purge(t); note(t, "Система", "Время доступа истекло, файлы удалены", access="none"); t["access"] = "none"
    files = [{"id": str(f["_id"]), "name": f["filename"], "size": f["length"]}
             for f in db.fs.files.find({"ticket": t["_id"]})] if active(t) else []
    return {"id": str(t["_id"]), "email": t["email"], "status": t["status"], "access": t["access"],
            "until": t.get("until", 0), "log": t["log"], "files": files}

@api.get("/tickets")
def tickets(u=Depends(current)):
    q = {} if is_admin(u) else {"email": u["email"]}
    return [row(t) for t in db.tickets.find(q).sort("_id", -1)]
@api.post("/tickets")
def add(d: Text, u=Depends(current)):
    db.tickets.insert_one({"email": u["email"], "status": "Новое", "access": "none",
                           "log": [{"who": u["name"], "text": d.text, "at": int(time.time())}]})
    return {}
def opened(t):
    if t["status"] == "Решено": raise HTTPException(409, "Обращение закрыто")
    return t
@api.post("/tickets/{tid}/message")
def message(tid: str, d: Text, u=Depends(current)):
    note(opened(ticket(tid, u)), "Поддержка" if is_admin(u) else u["name"], d.text); return {}
@api.post("/tickets/{tid}/request")
def request_access(tid: str, u=Depends(admin)):
    note(opened(ticket(tid, u)), "Поддержка", "Запрошен доступ к файлам", access="requested"); return {}
@api.post("/tickets/{tid}/consent")
def consent(tid: str, d: Consent, u=Depends(current)):
    t = opened(ticket(tid, u))
    if t["email"] != u["email"] or t["access"] != "requested": raise HTTPException(403, "Нет запроса")
    if d.allow: note(t, u["name"], "Доступ разрешён на 30 минут", access="granted", until=int(time.time()) + TTL)
    else: note(t, u["name"], "Доступ отклонён", access="none")
    return {}
@api.post("/tickets/{tid}/stop")
def stop(tid: str, u=Depends(current)):
    t = ticket(tid, u); purge(t); note(t, u["name"], "Доступ завершён, файлы удалены", access="none"); return {}
@api.post("/tickets/{tid}/close")
def close(tid: str, u=Depends(admin)):
    t = ticket(tid, u); purge(t); note(t, "Поддержка", "Решено, файлы удалены", access="none", status="Решено"); return {}
@api.post("/tickets/{tid}/files")
def upload(tid: str, file: UploadFile, u=Depends(current)):
    t = ticket(tid, u)
    if t["email"] != u["email"] or not active(t): raise HTTPException(403, "Сначала разрешите доступ")
    if db.fs.files.count_documents({"ticket": t["_id"]}) >= MAX_FILES: raise HTTPException(413, "Не больше 20 файлов")
    data = file.file.read(MAX_FILE + 1)
    if len(data) > MAX_FILE: raise HTTPException(413, "Файл больше 10 МБ")
    fs.put(data, filename=file.filename, ticket=t["_id"])
    note(t, u["name"], f"Отправлен файл: {file.filename}"); return {}
@api.get("/tickets/{tid}/files/{fid}")
def download(tid: str, fid: str, u=Depends(current)):
    t = ticket(tid, u)
    if not active(t): raise HTTPException(403, "Доступ закрыт")
    f = fs.find_one({"_id": ObjectId(fid), "ticket": t["_id"]}) if ObjectId.is_valid(fid) else None
    if not f: raise HTTPException(404, "Не найдено")
    if is_admin(u): note(t, "Поддержка", f"Скачан файл: {f.filename}")
    return Response(f.read(), media_type="application/octet-stream",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(f.filename)}"})

BIG, QUOTA = 50 * 1024 * 1024, 300 * 1024 * 1024
def used(u): return sum(f["length"] for f in db.fs.files.find({"owner": u["_id"]}))
def own(fid, u):
    f = fs.find_one({"_id": ObjectId(fid), "owner": u["_id"]}) if ObjectId.is_valid(fid) else None
    if not f: raise HTTPException(404, "Файл не найден")
    return f
@api.get("/files")
def my_files(u=Depends(current)):
    return [{"id": str(f["_id"]), "name": f["filename"], "size": f["length"], "device": f.get("device", "")}
            for f in db.fs.files.find({"owner": u["_id"]}).sort("_id", -1)]
@api.post("/files")
def my_upload(file: UploadFile, device: str = Form("", max_length=30), u=Depends(current)):
    if file.size > BIG: raise HTTPException(413, "Файл больше 50 МБ")
    if used(u) + file.size > QUOTA: raise HTTPException(413, "Хранилище заполнено (300 МБ), удалите лишнее")
    fs.put(file.file, filename=file.filename, owner=u["_id"], device=device); return {}
@api.get("/files/{fid}")
def my_download(fid: str, u=Depends(current)):
    f = own(fid, u)
    return StreamingResponse(iter(lambda: f.read(262144), b""), media_type="application/octet-stream",
                             headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(f.filename)}"})
@api.delete("/files/{fid}")
def my_delete(fid: str, u=Depends(current)):
    fs.delete(own(fid, u)._id); return {}

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_methods=["*"], allow_headers=["*"])
app.include_router(api)

@app.on_event("startup")
def seed():
    db.users.create_index("email", unique=True)
    pw = os.getenv("ADMIN_PASSWORD", "")
    if len(pw) >= 8:
        db.users.update_one({"email": ADMIN}, {"$set": {"password": hashed(pw)}, "$setOnInsert": {"name": "Администратор"}}, upsert=True)

static = Path(__file__).parent.parent / "out"
if static.exists(): app.mount("/", StaticFiles(directory=static, html=True))
