import sqlite3

import pytest

from app import create_app
from database import get_db


def test_crud_complete(client, headers, saved_history):
    simulation_id = saved_history["id"]
    response = client.get("/api/simulations", headers=headers)
    assert response.json["data"]["total"] == 1
    assert response.json["data"]["items"] == [saved_history]
    assert saved_history["user_id"] == 1
    assert "result_receipt" not in saved_history
    assert client.get(f"/api/simulations/{simulation_id}", headers=headers).json["data"] == saved_history

    patch = client.patch(f"/api/simulations/{simulation_id}", headers=headers, json={"notes": "Catatan baru"})
    assert patch.status_code == 200
    assert patch.json["data"]["title"] == saved_history["title"]
    assert patch.json["data"]["notes"] == "Catatan baru"
    put = client.put(f"/api/simulations/{simulation_id}", headers=headers, json={"title": "Judul baru", "notes": ""})
    assert put.status_code == 200
    assert put.json["data"]["title"] == "Judul baru"
    assert put.json["data"]["result_status"] == saved_history["result_status"]

    assert client.delete(f"/api/simulations/{simulation_id}", headers=headers).status_code == 200
    assert client.get(f"/api/simulations/{simulation_id}", headers=headers).status_code == 404
    assert client.get("/api/simulations", headers=headers).json["data"]["total"] == 0


def test_cross_user_read_update_delete_are_denied(client, headers, bob_headers, saved_history):
    url = f"/api/simulations/{saved_history['id']}"
    assert client.get("/api/simulations", headers=bob_headers).json["data"]["total"] == 0
    for method, body in [("GET", None), ("PATCH", {"title": "Hacked"}), ("PUT", {"notes": "Hacked"}), ("DELETE", None)]:
        response = client.open(url, method=method, headers=bob_headers, json=body)
        assert response.status_code == 404
    assert client.get(url, headers=headers).json["data"] == saved_history


@pytest.mark.parametrize("field,value", [
    ("user_id", 2), ("id", 99), ("scenario_type", "mitm"),
    ("result_status", "handshake_aborted"), ("created_at", "fake"),
])
def test_immutable_fields_cannot_be_updated(client, headers, saved_history, field, value):
    response = client.patch(f"/api/simulations/{saved_history['id']}", headers=headers, json={field: value})
    assert response.status_code == 400


@pytest.mark.parametrize("change", [
    {"title": " "}, {"title": "x" * 121}, {"title": 1}, {"notes": None},
    {"notes": "x" * 2001}, {"title": "bad\x00data"}, {"user_id": 2},
    {"scenario_type": "unknown"}, {"result_status": "unknown"},
])
def test_create_validation(client, headers, valid_history_body, change):
    response = client.post("/api/simulations", headers=headers, json={**valid_history_body, **change})
    assert response.status_code == 400


@pytest.mark.parametrize("body", [[], None, {}, {"title": ""}, {"notes": 3}])
def test_invalid_update_json(client, headers, saved_history, body):
    response = client.patch(f"/api/simulations/{saved_history['id']}", headers=headers, json=body)
    assert response.status_code == 400


def test_client_cannot_forge_simulation_result(client, headers, valid_history_body, bob_headers):
    no_receipt = {key: value for key, value in valid_history_body.items() if key != "result_receipt"}
    assert client.post("/api/simulations", headers=headers, json=no_receipt).status_code == 400
    for change in [{"result_receipt": "fake"}, {"scenario_type": "mitm"}, {"result_status": "handshake_aborted"}]:
        assert client.post("/api/simulations", headers=headers, json={**valid_history_body, **change}).status_code == 400
    assert client.post("/api/simulations", headers=bob_headers, json=valid_history_body).status_code == 403


def test_receipt_expiration(client, headers, valid_history_body, monkeypatch):
    monkeypatch.setattr("services.result_receipts.RECEIPT_MAX_AGE", -1)
    response = client.post("/api/simulations", headers=headers, json=valid_history_body)
    assert response.status_code == 400
    assert "kedaluwarsa" in response.json["message"]


def test_sql_like_title_is_stored_as_data(client, headers, valid_history_body, app):
    title = "'; DROP TABLE users; --"
    response = client.post("/api/simulations", headers=headers, json={**valid_history_body, "title": title})
    assert response.status_code == 201
    assert response.json["data"]["title"] == title
    with app.app_context():
        assert get_db().execute("SELECT count(*) FROM users").fetchone()[0] == 2


def test_pagination(client, headers, valid_history_body):
    for title in ["First", "Second", "Third"]:
        assert client.post("/api/simulations", headers=headers, json={**valid_history_body, "title": title}).status_code == 201
    response = client.get("/api/simulations?limit=1&offset=1", headers=headers)
    assert response.json["data"]["total"] == 3
    assert len(response.json["data"]["items"]) == 1
    assert response.json["data"]["items"][0]["title"] == "Second"
    for query in ["limit=0", "limit=101", "offset=-1", "limit=foo"]:
        assert client.get(f"/api/simulations?{query}", headers=headers).status_code == 400


def test_history_persists_after_app_restart(app, saved_history, headers):
    restarted = create_app({
        "TESTING": True, "DATABASE": app.config["DATABASE"], "JWT_SECRET": app.config["JWT_SECRET"],
    }).test_client()
    assert restarted.get(f"/api/simulations/{saved_history['id']}", headers=headers).json["data"] == saved_history


def test_foreign_key_rejects_history_without_owner(app):
    with app.app_context(), pytest.raises(sqlite3.IntegrityError):
        with get_db() as connection:
            connection.execute(
                """INSERT INTO simulation_history (user_id, title, scenario_type, result_status)
                   VALUES (?, ?, ?, ?)""",
                (999, "test", "handshake", "secure_channel_established"),
            )


def test_missing_history_is_404(client, headers):
    assert client.get("/api/simulations/999", headers=headers).status_code == 404
    assert client.delete("/api/simulations/999", headers=headers).status_code == 404


def test_oversized_or_malformed_json_has_safe_error(client, headers):
    response = client.post("/api/simulations", headers=headers, data="{" + "x" * 20000, content_type="application/json")
    assert response.status_code == 413
    response = client.post("/api/simulations", headers=headers, data="{bad", content_type="application/json")
    assert response.status_code == 400
