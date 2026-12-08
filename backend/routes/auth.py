import datetime
import bcrypt
import jwt
from flask import Blueprint, request, jsonify
from middleware.auth_middleware import token_required, TOKEN_BLOCKLIST, get_jwt_secret

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

# Penyimpanan user sementara di memori (nanti tinggal disambung ke SQLite Khadavi)
TEMP_USERS_DB = []


@auth_bp.route("/register", methods=["POST"])
def register():
    body = request.get_json(silent=True) or {}
    name = (body.get("name") or "").strip()
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    # Validasi input dasar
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

    # Cek email unik
    if any(u["email"] == email for u in TEMP_USERS_DB):
        return jsonify({
            "success": False,
            "message": "Email sudah terdaftar.",
            "data": None
        }), 400

    # Hash password menggunakan bcrypt
    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    new_user = {
        "id": len(TEMP_USERS_DB) + 1,
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "created_at": datetime.datetime.utcnow().isoformat() + "Z"
    }
    TEMP_USERS_DB.append(new_user)

    return jsonify({
        "success": True,
        "message": "Registrasi berhasil.",
        "data": {
            "id": new_user["id"],
            "name": new_user["name"],
            "email": new_user["email"],
            "created_at": new_user["created_at"]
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

    user = next((u for u in TEMP_USERS_DB if u["email"] == email), None)

    # Verifikasi email dan password bcrypt
    if not user or not bcrypt.checkpw(password.encode("utf-8"), user["password_hash"].encode("utf-8")):
        return jsonify({
            "success": False,
            "message": "Email atau password salah.",
            "data": None
        }), 401

    # Terbitkan JWT Access Token (berlaku 24 jam)
    payload = {
        "user_id": user["id"],
        "email": user["email"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24)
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
    # Masukkan token aktif ke blocklist agar tidak bisa digunakan lagi
    TOKEN_BLOCKLIST.add(token)

    return jsonify({
        "success": True,
        "message": "Logout berhasil. Token telah dinonaktifkan.",
        "data": None
    }), 200


@auth_bp.route("/me", methods=["GET"])
@token_required
def get_me(current_user_id, token):
    user = next((u for u in TEMP_USERS_DB if u["id"] == current_user_id), None)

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
