import secrets

import bcrypt
import pytest

from app import create_app
from database import get_db
from middleware.auth_middleware import TOKEN_BLOCKLIST
from models.users import create_user


@pytest.fixture
def app(tmp_path):
    TOKEN_BLOCKLIST.clear()
    app = create_app({
        "TESTING": True,
        "DATABASE": str(tmp_path / "test.sqlite3"),
        "JWT_SECRET": secrets.token_hex(32),
    })
    # Rounds rendah hanya untuk fixture test, bukan register aplikasi.
    password_hash = bcrypt.hashpw(b"password-test", bcrypt.gensalt(rounds=4)).decode()
    with app.app_context():
        create_user("Alice", "alice@example.test", password_hash)
        create_user("Bob", "bob@example.test", password_hash)
    yield app
    TOKEN_BLOCKLIST.clear()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def headers(client):
    response = client.post("/api/auth/login", json={
        "email": "alice@example.test", "password": "password-test",
    })
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json['data']['access_token']}"}


@pytest.fixture
def bob_headers(client):
    response = client.post("/api/auth/login", json={
        "email": "bob@example.test", "password": "password-test",
    })
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json['data']['access_token']}"}


@pytest.fixture
def valid_history_body(client, headers):
    response = client.post("/api/simulate/handshake", headers=headers, json={})
    assert response.status_code == 200
    result = response.json["data"]
    return {
        "title": "Percobaan pertama",
        "scenario_type": result["scenario"],
        "result_status": result["status"],
        "notes": "Catatan percobaan",
        "result_receipt": result["result_receipt"],
    }


@pytest.fixture
def saved_history(client, headers, valid_history_body):
    response = client.post("/api/simulations", headers=headers, json=valid_history_body)
    assert response.status_code == 201
    return response.json["data"]
