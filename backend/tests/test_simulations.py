import json

import pytest

from services import simulation


def test_handshake_runs_crypto_and_does_not_autosave(client, headers):
    response = client.post("/api/simulate/handshake", headers=headers)
    assert response.status_code == 200
    result = response.json["data"]
    assert result["scenario"] == "handshake"
    assert result["status"] == "secure_channel_established"
    assert result["verification"] == {"signature_valid": True, "session_keys_match": True, "message_verified": True}
    assert [step["code"] for step in result["steps"]] == [
        "client_hello", "server_hello", "sign_transcript", "verify_signature", "key_exchange", "derive_key", "verify_message",
    ]
    assert len(result["events"]) == len(result["steps"])
    assert client.get("/api/simulations", headers=headers).json["data"]["total"] == 0


@pytest.mark.parametrize("attack_type", ["public_key", "transcript"])
def test_mitm_aborts_before_key_derivation(client, headers, attack_type, monkeypatch):
    def must_not_be_called(*_args, **_kwargs):
        pytest.fail("MITM gagal autentikasi harus berhenti sebelum derivasi key/enkripsi")
    monkeypatch.setattr(simulation, "derive_shared_secret", must_not_be_called)
    monkeypatch.setattr(simulation, "derive_session_key", must_not_be_called)
    monkeypatch.setattr(simulation, "encrypt", must_not_be_called)
    response = client.post("/api/simulate/mitm", headers=headers, json={"attack_type": attack_type})
    assert response.status_code == 200
    assert response.json["success"] is True
    result = response.json["data"]
    assert result["status"] == "handshake_aborted"
    assert result["verification"]["signature_valid"] is False
    assert result["verification"]["session_keys_match"] is None
    assert result["steps"][-1]["status"] == "failed"


def test_mitm_result_can_be_saved(client, headers):
    result = client.post("/api/simulate/mitm", headers=headers, json={}).json["data"]
    response = client.post("/api/simulations", headers=headers, json={
        "title": "Serangan terdeteksi", "scenario_type": result["scenario"],
        "result_status": result["status"], "result_receipt": result["result_receipt"],
    })
    assert response.status_code == 201
    assert response.json["data"]["result_status"] == "handshake_aborted"


def test_repeated_runs_have_consistent_status_and_fresh_transcripts(client, headers):
    fingerprints = set()
    for _ in range(5):
        for scenario, status in [("handshake", "secure_channel_established"), ("mitm", "handshake_aborted")]:
            result = client.post(f"/api/simulate/{scenario}", headers=headers, json={}).json["data"]
            assert result["status"] == status
            fingerprints.add(result["public_fingerprints"]["transcript"])
    assert len(fingerprints) == 10


def test_response_does_not_leak_private_material(client, headers, monkeypatch, caplog):
    secrets = []
    real_exchange = simulation.derive_shared_secret
    real_derive = simulation.derive_session_key

    def track_exchange(*args, **kwargs):
        secret = real_exchange(*args, **kwargs)
        secrets.append(secret)
        return secret

    def track_derive(*args, **kwargs):
        key = real_derive(*args, **kwargs)
        secrets.append(key)
        return key

    monkeypatch.setattr(simulation, "derive_shared_secret", track_exchange)
    monkeypatch.setattr(simulation, "derive_session_key", track_derive)
    result = client.post("/api/simulate/handshake", headers=headers, json={}).json
    assert set(result["data"]) == {
        "scenario", "status", "steps", "events", "summary", "verification", "public_fingerprints", "result_receipt",
    }
    assert set(result["data"]["public_fingerprints"]) == {
        "bob_identity", "alice_ephemeral", "bob_ephemeral", "transcript",
    }
    output = json.dumps(result) + caplog.text
    for secret in secrets:
        assert secret.hex() not in output


@pytest.mark.parametrize("path,body", [
    ("handshake", {"status": "secure_channel_established"}), ("handshake", []),
    ("mitm", {"attack_type": "unknown"}), ("mitm", {"attack_type": []}),
    ("mitm", {"user_id": 2}),
])
def test_simulation_input_validation(client, headers, path, body):
    assert client.post(f"/api/simulate/{path}", headers=headers, json=body).status_code == 400


@pytest.mark.parametrize("method,path", [
    ("GET", "/api/simulations"), ("POST", "/api/simulations"),
    ("GET", "/api/simulations/1"), ("PATCH", "/api/simulations/1"),
    ("PUT", "/api/simulations/1"), ("DELETE", "/api/simulations/1"),
    ("POST", "/api/simulate/handshake"), ("POST", "/api/simulate/mitm"),
])
def test_every_private_route_requires_jwt(client, method, path):
    assert client.open(path, method=method, json={}).status_code == 401


def test_transcript_serialization_is_canonical_and_binds_hellos():
    first = simulation.build_transcript({"role": "Alice", "random": "abc"}, {"role": "Bob"})
    assert first == simulation.build_transcript({"random": "abc", "role": "Alice"}, {"role": "Bob"})
    assert first != simulation.build_transcript({"random": "changed", "role": "Alice"}, {"role": "Bob"})
