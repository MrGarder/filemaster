def test_auth(client, people):
    assert client.get("/api/me").status_code == 401
    assert client.get("/api/me", headers=people["user"]).json()["admin"] is False
    assert client.get("/api/users", headers=people["user"]).status_code == 403
    assert client.get("/api/users", headers=people["admin"]).status_code == 200
    bad = {"email": "u@test.ru", "password": "wrong-password"}
    assert client.post("/api/login", json=bad).status_code == 401
    taken = {"email": "admin@test.ru", "password": "password123", "name": "Чужой"}
    assert client.post("/api/register", json=taken).status_code == 409

def test_files_are_private(client, people):
    u = people["user"]
    assert client.post("/api/files", headers=u, files={"file": ("a.txt", b"hello")}).status_code == 200
    fid = client.get("/api/files", headers=u).json()[0]["id"]
    assert client.get(f"/api/files/{fid}", headers=u).content == b"hello"
    for who in ("other", "admin"):
        assert client.get(f"/api/files/{fid}", headers=people[who]).status_code == 404
        assert client.delete(f"/api/files/{fid}", headers=people[who]).status_code == 404
    assert client.delete(f"/api/files/{fid}", headers=u).status_code == 200

def test_support_access(client, people):
    u, a = people["user"], people["admin"]
    client.post("/api/tickets", headers=u, json={"text": "Помогите"})
    tid = client.get("/api/tickets", headers=u).json()[0]["id"]
    url = f"/api/tickets/{tid}"
    up = lambda: client.post(f"{url}/files", headers=u, files={"file": ("b.txt", b"data")})
    assert up().status_code == 403
    assert client.post(f"{url}/message", headers=people["other"], json={"text": "x"}).status_code == 404
    client.post(f"{url}/request", headers=a)
    assert client.post(f"{url}/consent", headers=a, json={"allow": True}).status_code == 403
    client.post(f"{url}/consent", headers=u, json={"allow": True})
    assert up().status_code == 200
    fid = client.get("/api/tickets", headers=a).json()[0]["files"][0]["id"]
    assert client.get(f"{url}/files/{fid}", headers=a).content == b"data"
    client.post(f"{url}/stop", headers=u)
    assert client.get(f"{url}/files/{fid}", headers=a).status_code == 403

def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
