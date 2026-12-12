import datetime
import sqlite3
import bcrypt
import jwt
from flask import Blueprint, request, jsonify
from database import get_db
from middleware.auth_middleware import token_required, TOKEN_BLOCKLIST, get_jwt_secret

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/register", methods=["POST"])
def register():
    body = request.get_json(silent=True) or {}
    name = (body.get("name") or "").strip()
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    if not name or not email or not password:
        return jsonify({
            "success": False,
            "message": "Nama, email, dan password wajib diisi.",
            "data": None
        }), 400

    if len(password) < 6:
        return jsonify({
            "success": False,
            "message": "Password minimal 6 karakter.",
            "data": None
        }), 400

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")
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
    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    if not email or not password:
        return jsonify({
            "success": False,
            "message": "Email dan password wajib diisi.",
            "data": None
        }), 400

    db = get_db()
    user = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

    if not user or not bcrypt.checkpw(
        password.encode("utf-8"), user["password_hash"].encode("utf-8")
    ):
        return jsonify({
            "success": False,
            "message": "Email atau password salah.",
            "data": None
        }), 401

    payload = {
        "user_id": user["id"],
        "email": user["email"],
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=24)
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