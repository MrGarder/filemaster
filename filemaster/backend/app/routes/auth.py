import hmac
from fastapi import APIRouter, Depends, HTTPException
from pymongo.errors import DuplicateKeyError
from ..config import ADMIN
from ..db import db
from ..schemas import Login, Register
from ..security import admin, current, digest, hashed, is_admin, session

api = APIRouter()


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
