import datetime
import re
import sqlite3
import uuid
import bcrypt
import jwt
from flask import Blueprint, request, jsonify
from database import get_db
from middleware.auth_middleware import token_required, TOKEN_BLOCKLIST, get_jwt_secret

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

@auth_bp.route("/register", methods=["POST"])
def register():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({
            "success": False,
            "message": "Format request JSON tidak valid.",
            "data": None
        }), 400

    raw_name = body.get("name")
    raw_email = body.get("email")
    raw_password = body.get("password")

    if not isinstance(raw_name, str) or not isinstance(raw_email, str) or not isinstance(raw_password, str):
        return jsonify({
            "success": False,
            "message": "Nama, email, dan password harus berupa teks.",
            "data": None
        }), 400

    if "\x00" in raw_name or "\x00" in raw_email or "\x00" in raw_password:
        return jsonify({
            "success": False,
            "message": "Input mengandung karakter tidak valid.",
            "data": None
        }), 400

    name = raw_name.strip()
    email = raw_email.strip().lower()
    password = raw_password

    if not name or len(name) > 100:
        return jsonify({
            "success": False,
            "message": "Nama wajib diisi (maksimal 100 karakter).",
            "data": None
        }), 400

    if not email or len(email) > 254 or not EMAIL_REGEX.match(email):
        return jsonify({
            "success": False,
            "message": "Format email tidak valid.",
            "data": None
        }), 400

    if len(password) < 6 or len(password) > 128:
        return jsonify({
            "success": False,
            "message": "Password harus 6 hingga 128 karakter.",
            "data": None
        }), 400

    try:
        password_hash = bcrypt.hashpw(
            password.encode("utf-8"), bcrypt.gensalt()
        ).decode("utf-8")
    except (ValueError, UnicodeEncodeError):
        return jsonify({
            "success": False,
            "message": "Password mengandung karakter yang tidak didukung.",
            "data": None
        }), 400

    created_at = datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z")

    db = get_db()
    try:
        cursor = db.execute(
            "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (name, email, password_hash, created_at)
        )
        db.commit()
        user_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        return jsonify({
            "success": False,
            "message": "Email sudah terdaftar.",
            "data": None
        }), 400

    return jsonify({
        "success": True,
        "message": "Registrasi berhasil.",
        "data": {
            "id": user_id,
            "name": name,
            "email": email,
            "created_at": created_at
        }
    }), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({
            "success": False,
            "message": "Format request JSON tidak valid.",
            "data": None
        }), 400

    raw_email = body.get("email")
    raw_password = body.get("password")

    if not isinstance(raw_email, str) or not isinstance(raw_password, str):
        return jsonify({
            "success": False,
            "message": "Email dan password wajib diisi dengan benar.",
            "data": None
        }), 400

    if "\x00" in raw_email or "\x00" in raw_password:
        return jsonify({
            "success": False,
            "message": "Email atau password salah.",
            "data": None
        }), 401

    email = raw_email.strip().lower()
    password = raw_password

    if not email or not password:
        return jsonify({
            "success": False,
            "message": "Email dan password wajib diisi.",
            "data": None
        }), 400

    db = get_db()
    user = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

    try:
        is_valid = bool(user) and bcrypt.checkpw(
            password.encode("utf-8"), user["password_hash"].encode("utf-8")
        )
    except (ValueError, UnicodeEncodeError):
        is_valid = False

    if not is_valid:
        return jsonify({
            "success": False,
            "message": "Email atau password salah.",
            "data": None
        }), 401

    now = datetime.datetime.now(datetime.timezone.utc)
    payload = {
        "user_id": user["id"],
        "email": user["email"],
        "jti": str(uuid.uuid4()),
        "iat": now,
        "exp": now + datetime.timedelta(hours=24)
    }
    access_token = jwt.encode(payload, get_jwt_secret(), algorithm="HS256")

    return jsonify({
        "success": True,
        "message": "Login berhasil.",
        "data": {
            "access_token": access_token,
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"]
            }
        }
    }), 200

@auth_bp.route("/logout", methods=["POST"])
@token_required
def logout(current_user_id, token):
    TOKEN_BLOCKLIST.add(token)

    return jsonify({
        "success": True,
        "message": "Logout berhasil. Token telah dinonaktifkan.",
        "data": None
    }), 200

@auth_bp.route("/me", methods=["GET"])
@token_required
def get_me(current_user_id, token):
    db = get_db()
    user = db.execute(
        "SELECT id, name, email, created_at FROM users WHERE id = ?",
        (current_user_id,)
    ).fetchone()

    if not user:
        return jsonify({
            "success": False,
            "message": "Pengguna tidak ditemukan.",
            "data": None
        }), 404

    return jsonify({
        "success": True,
        "message": "Profil pengguna berhasil diambil.",
        "data": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "created_at": user["created_at"]
        }
    }), 200