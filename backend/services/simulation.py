"""Orkestrasi edukatif yang memanggil primitif KDI, bukan status sukses buatan.

Identitas Bob disiapkan oleh backend sebelum simulasi, tidak diambil dari pesan
jaringan. Transcript JSON kanonis mengikat peran, random, algoritma, dan key.
"""

import copy
import hmac
import json
import os

from crypto import (
    decrypt,
    derive_session_key,
    derive_shared_secret,
    deserialize_ecdh_public_key,
    encrypt,
    fingerprint,
    generate_ephemeral_keypair,
    serialize_ecdh_public_key,
    serialize_identity_public_key,
    sha256_digest,
    sign_transcript,
    verify_transcript,
)


def build_transcript(client_hello, server_hello):
    return json.dumps({
        "protocol": "SecureLink-educational-v1",
        "client_hello": client_hello,
        "server_hello": server_hello,
    }, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def run_simulation(scenario, bob_identity, attack_type="public_key"):
    if scenario not in {"handshake", "mitm"}:
        raise ValueError("Skenario simulasi tidak didukung")
    if attack_type not in {"public_key", "transcript"}:
        raise ValueError("Jenis manipulasi tidak didukung")

    steps = []
    events = []

    def record(code, title, actor, message, status="passed"):
        steps.append({
            "order": len(steps) + 1, "code": code, "title": title, "status": status,
        })
        events.append({
            "order": len(events) + 1,
            "actor": actor,
            "level": "warning" if status == "failed" else "info",
            "message": message,
        })

    # Public key identitas dipercaya Alice dari konfigurasi lokal sejak awal.
    bob_signing_key, trusted_bob_identity = bob_identity
    alice_private, alice_public = generate_ephemeral_keypair()
    bob_private, bob_public = generate_ephemeral_keypair()
    client_hello = {
        "role": "Alice", "peer": "Bob", "random": os.urandom(32).hex(),
        "algorithms": ["X25519", "Ed25519", "HKDF-SHA256", "AES-256-GCM"],
        "public_key": serialize_ecdh_public_key(alice_public).hex(),
    }
    server_hello = {
        "role": "Bob", "peer": "Alice", "random": os.urandom(32).hex(),
        "algorithms": client_hello["algorithms"],
        "public_key": serialize_ecdh_public_key(bob_public).hex(),
        "identity_public_key": serialize_identity_public_key(trusted_bob_identity).hex(),
    }
    transcript = build_transcript(client_hello, server_hello)
    record("client_hello", "Client Hello", "Alice", "Alice mengirim parameter dan public key ephemeral.")
    record("server_hello", "Server Hello", "Bob", "Bob membalas dengan parameter dan public key ephemeral.")
    signature = sign_transcript(bob_signing_key, transcript)
    record("sign_transcript", "Tanda tangan Bob", "Bob", "Bob menandatangani transcript menggunakan Ed25519.")

    received_server_hello = copy.deepcopy(server_hello)
    if scenario == "mitm":
        if attack_type == "public_key":
            _, mallory_public = generate_ephemeral_keypair()
            received_server_hello["public_key"] = serialize_ecdh_public_key(mallory_public).hex()
            message = "Mallory mengganti public key ECDH Bob di Server Hello."
        else:
            received_server_hello["random"] = bytes(32).hex()
            message = "Mallory mengubah random Bob sehingga transcript berubah."
        record("mitm_manipulation", "Manipulasi Mallory", "Mallory", message)

    received_transcript = build_transcript(client_hello, received_server_hello)
    signature_valid = verify_transcript(trusted_bob_identity, received_transcript, signature)
    fingerprints = {
        "bob_identity": fingerprint(serialize_identity_public_key(trusted_bob_identity)),
        "alice_ephemeral": fingerprint(serialize_ecdh_public_key(alice_public)),
        "bob_ephemeral": fingerprint(serialize_ecdh_public_key(bob_public)),
        "transcript": fingerprint(received_transcript),
    }
    if not signature_valid:
        record("verify_signature", "Verifikasi identitas", "Alice",
               "Tanda tangan tidak cocok dengan transcript yang diterima; handshake dibatalkan.", "failed")
        return {
            "scenario": scenario, "status": "handshake_aborted",
            "steps": steps, "events": events,
            "summary": "Manipulasi terdeteksi. Tidak ada secure channel atau session key yang digunakan.",
            "verification": {"signature_valid": False, "session_keys_match": None, "message_verified": False},
            "public_fingerprints": fingerprints,
        }

    record("verify_signature", "Verifikasi identitas", "Alice", "Tanda tangan cocok dengan public key identitas Bob yang dipercaya.")
    alice_secret = derive_shared_secret(
        alice_private,
        deserialize_ecdh_public_key(bytes.fromhex(received_server_hello["public_key"])),
    )
    bob_secret = derive_shared_secret(
        bob_private, deserialize_ecdh_public_key(bytes.fromhex(client_hello["public_key"]))
    )
    record("key_exchange", "Pertukaran kunci", "Alice/Bob", "Masing-masing pihak menghitung shared secret secara lokal, tanpa mengirim nilainya.")
    salt = sha256_digest(bytes.fromhex(client_hello["random"]) + bytes.fromhex(server_hello["random"]))
    alice_key = derive_session_key(alice_secret, received_transcript, salt=salt)
    bob_key = derive_session_key(bob_secret, transcript, salt=salt)
    if not hmac.compare_digest(alice_key, bob_key):
        raise RuntimeError("Validasi session key simulasi gagal")
    record("derive_key", "Derivasi session key", "Alice/Bob", "HKDF-SHA256 menghasilkan session key yang cocok dan terikat transcript.")

    # Pesan uji internal membuktikan AES-GCM berjalan; bukan fitur chat publik.
    plaintext = b"SecureLink internal channel verification"
    packet = encrypt(alice_key, plaintext, received_transcript)
    if decrypt(bob_key, packet, transcript) != plaintext:
        raise RuntimeError("Verifikasi pesan simulasi gagal")
    record("verify_message", "Verifikasi secure channel", "Bob", "Pesan uji AES-256-GCM berhasil didekripsi dan authentication tag valid.")
    return {
        "scenario": scenario, "status": "secure_channel_established",
        "steps": steps, "events": events,
        "summary": "Autentikasi valid, session key cocok, dan pesan uji AES-GCM terverifikasi.",
        "verification": {"signature_valid": True, "session_keys_match": True, "message_verified": True},
        "public_fingerprints": fingerprints,
    }
