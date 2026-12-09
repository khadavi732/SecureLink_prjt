import datetime

import bcrypt
import jwt
import pytest

from app import create_app
from database import get_db, init_db
from models.users import get_user_by_email


def test_health_and_schema(app, client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json["data"] == {"status": "ok", "database": "ok"}
    with app.app_context():
        columns = [row["name"] for row in get_db().execute("PRAGMA table_info(users)")]
        assert columns == ["id", "name", "email", "password_hash", "created_at"]
        assert get_db().execute("PRAGMA foreign_keys").fetchone()[0] == 1
        init_db()
        assert get_db().execute("SELECT count(*) FROM users").fetchone()[0] == 2


def test_registration_persists_hashed_user(app, client):
    response = client.post("/api/auth/register", json={
        "name": " Charlie ", "email": " CHARLIE@example.test ", "password": "password-test",
    })
    assert response.status_code == 201
    assert response.json["data"]["name"] == "Charlie"
    assert "password" not in response.get_data(as_text=True)
    with app.app_context():
        user = get_user_by_email("charlie@example.test")
        assert user["password_hash"] != "password-test"
        assert bcrypt.checkpw(b"password-test", user["password_hash"].encode())

    # App baru memakai database sama: user tidak hilang ketika proses dibuat ulang.
    restarted = create_app({
        "TESTING": True, "DATABASE": app.config["DATABASE"], "JWT_SECRET": app.config["JWT_SECRET"],
    }).test_client()
    login = restarted.post("/api/auth/login", json={
        "email": "charlie@example.test", "password": "password-test",
    })
    assert login.status_code == 200
    assert "password_hash" not in login.get_data(as_text=True)


def test_duplicate_email_is_case_insensitive(client):
    response = client.post("/api/auth/register", json={
        "name": "Duplicate", "email": "ALICE@EXAMPLE.TEST", "password": "password-test",
    })
    assert response.status_code == 400


@pytest.mark.parametrize("body", [
    [], None, {"name": 123, "email": "a@example.test", "password": "password-test"},
    {"name": "Alice", "email": "invalid", "password": "password-test"},
    {"name": "Alice", "email": "a@example.test", "password": "short"},
    {"name": "Alice", "email": "a@example.test", "password": "é" * 37},
])
def test_invalid_register_does_not_crash(client, body):
    response = client.post("/api/auth/register", json=body)
    assert response.status_code == 400
    assert response.json["success"] is False


def test_login_errors_do_not_reveal_email_membership(client):
    wrong_password = client.post("/api/auth/login", json={
        "email": "alice@example.test", "password": "wrong-password",
    })
    unknown_email = client.post("/api/auth/login", json={
        "email": "unknown@example.test", "password": "wrong-password",
    })
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json == unknown_email.json


def test_me_uses_sqlite_and_never_returns_hash(client, headers):
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json["data"]["email"] == "alice@example.test"
    assert "password_hash" not in response.json["data"]


@pytest.mark.parametrize("header", [None, "", "Bearer", "Bearer ", "Basic abc", "Bearer a b", "Bearer invalid"])
def test_invalid_authorization_rejected(client, header):
    response = client.get("/api/simulations", headers={} if header is None else {"Authorization": header})
    assert response.status_code == 401


@pytest.mark.parametrize("claims", [
    {"user_id": 1, "exp": 1},
    {"user_id": 1},
    {"user_id": "1", "exp": 4_102_444_800},
    {"user_id": True, "exp": 4_102_444_800},
    {"user_id": 999, "exp": 4_102_444_800},
])
def test_invalid_expired_or_missing_user_token(app, client, claims):
    token = jwt.encode(claims, app.config["JWT_SECRET"], algorithm="HS256")
    response = client.get("/api/simulations", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_wrong_signature_is_rejected(app, client):
    token = jwt.encode({"user_id": 1, "exp": 4_102_444_800}, "wrong-test-key" * 4, algorithm="HS256")
    assert client.get("/api/simulations", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_logout_blocks_all_private_features_and_relogin_works(client, headers, saved_history):
    response = client.post("/api/auth/logout", headers=headers)
    assert response.status_code == 200
    for method, path in [
        ("GET", "/api/auth/me"), ("GET", "/api/simulations"),
        ("POST", "/api/simulations"), ("GET", f"/api/simulations/{saved_history['id']}"),
        ("PATCH", f"/api/simulations/{saved_history['id']}"),
        ("DELETE", f"/api/simulations/{saved_history['id']}"),
        ("POST", "/api/simulate/handshake"), ("POST", "/api/simulate/mitm"),
    ]:
        assert client.open(path, method=method, headers=headers, json={}).status_code == 401
    login = client.post("/api/auth/login", json={"email": "alice@example.test", "password": "password-test"})
    new_headers = {"Authorization": f"Bearer {login.json['data']['access_token']}"}
    assert new_headers != headers
    assert client.get("/api/simulations", headers=new_headers).status_code == 200


def test_cors_allows_only_configured_origins(client):
    allowed = client.options("/api/simulations", headers={
        "Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Authorization,Content-Type",
    })
    assert allowed.headers["Access-Control-Allow-Origin"] == "http://localhost:5173"
    assert "Authorization" in allowed.headers["Access-Control-Allow-Headers"]
    denied = client.get("/api/health", headers={"Origin": "https://untrusted.example.test"})
    assert "Access-Control-Allow-Origin" not in denied.headers


def test_startup_requires_non_default_secret(tmp_path):
    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        create_app({"DATABASE": str(tmp_path / "unsafe.sqlite3"), "JWT_SECRET": ""})
