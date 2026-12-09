import datetime
import re
import sqlite3
import uuid
import bcrypt
import jwt
from flask import Blueprint, request, jsonify
from middleware.auth_middleware import token_required, TOKEN_BLOCKLIST, get_jwt_secret
from models.users import create_user, get_user_by_email, get_user_by_id, public_user
from services.validation import ApiError, json_object, text_field

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/register", methods=["POST"])
def register():
    body = json_object()
    name = text_field(body, "name", 100)
    email = text_field(body, "email", 254).lower()
    password = text_field(body, "password", 72, strip=False)

    # Validasi input dasar
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ApiError("Format email tidak valid.")

    if len(password) < 6 or len(password.encode("utf-8")) > 72:
        return jsonify({
            "success": False,
            "message": "Password minimal 6 karakter dan maksimal 72 byte UTF-8.",
            "data": None
        }), 400

    # Cek email unik
    if get_user_by_email(email) is not None:
        return jsonify({
            "success": False,
            "message": "Email sudah terdaftar.",
            "data": None
        }), 400

    # Hash password menggunakan bcrypt
    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    try:
        new_user = create_user(name, email, password_hash)
    except sqlite3.IntegrityError:
        # UNIQUE di SQLite tetap menangani register bersamaan untuk email sama.
        raise ApiError("Email sudah terdaftar.") from None

    return jsonify({
        "success": True,
        "message": "Registrasi berhasil.",
        "data": public_user(new_user)
    }), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    body = json_object()
    email = text_field(body, "email", 254).lower()
    password = text_field(body, "password", 72, strip=False)

    if len(password.encode("utf-8")) > 72:
        return jsonify({
            "success": False,
            "message": "Password maksimal 72 byte UTF-8.",
            "data": None
        }), 400

    user = get_user_by_email(email)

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
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=24),
        # Login ulang harus menghasilkan token baru walau dalam detik yang sama.
        "jti": str(uuid.uuid4())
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
    user = get_user_by_id(current_user_id)

    if not user:
        return jsonify({
            "success": False,
            "message": "Pengguna tidak ditemukan.",
            "data": None
        }), 404

    return jsonify({
        "success": True,
        "message": "Profil pengguna berhasil diambil.",
        "data": public_user(user)
    }), 200
