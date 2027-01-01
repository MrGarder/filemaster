from urllib.parse import quote
from bson import ObjectId
from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from ..config import BIG, QUOTA
from ..db import db, fs
from ..security import current

api = APIRouter()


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
