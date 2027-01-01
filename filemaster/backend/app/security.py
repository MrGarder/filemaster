import hashlib, hmac, secrets, time
from bson import ObjectId
from fastapi import Depends, Header, HTTPException
from .config import ADMIN, SECRET
from .db import db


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
