import os, sys
from pathlib import Path
import mongomock, pymongo, pytest
from mongomock.gridfs import enable_gridfs_integration

# Тесты работают с базой в памяти и никогда не подключаются к вашей Atlas
enable_gridfs_integration()
os.environ.update(SECRET_KEY="test-secret", ADMIN_EMAIL="admin@test.ru", ADMIN_PASSWORD="admin-password")
os.environ.pop("MONGODB_URI", None)
os.environ.pop("MONGODB_DB", None)
shared = mongomock.MongoClient()
pymongo.MongoClient = lambda *a, **k: shared
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi.testclient import TestClient
from main import app

@pytest.fixture
def client():
    shared.drop_database("filemaster")
    with TestClient(app) as c:
        yield c

def auth(r): return {"Authorization": f"Bearer {r.json()['token']}"}

@pytest.fixture
def people(client):
    reg = lambda e: auth(client.post("/api/register", json={"email": e, "password": "password123", "name": "Тест"}))
    return {"user": reg("u@test.ru"), "other": reg("o@test.ru"),
            "admin": auth(client.post("/api/login", json={"email": "admin@test.ru", "password": "admin-password"}))}
