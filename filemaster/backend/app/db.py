import os
from gridfs import GridFS
from pymongo import MongoClient


db = MongoClient(os.getenv("MONGODB_URI", "mongodb://localhost:27017"))[os.getenv("MONGODB_DB", "filemaster")]
fs = GridFS(db)
