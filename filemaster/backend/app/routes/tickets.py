import time
from urllib.parse import quote
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import Response
from ..config import MAX_FILE, MAX_FILES, TTL
from ..db import db, fs
from ..schemas import Consent, Text
from ..security import admin, current, is_admin

api = APIRouter()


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
