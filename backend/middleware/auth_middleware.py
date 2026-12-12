from functools import wraps
from flask import request, jsonify, current_app
import jwt
from database import get_db

# Menyimpan daftar token yang sudah logout (blocklist)
TOKEN_BLOCKLIST = set()

def get_jwt_secret():
    return current_app.config["JWT_SECRET"]

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not isinstance(auth_header, str) or not auth_header.startswith("Bearer "):
            return jsonify({
                "success": False,
                "message": "Token autentikasi tidak ditemukan atau format salah.",
                "data": None
            }), 401

        token = auth_header.split(" ", 1)[1].strip()
        if not token or token in TOKEN_BLOCKLIST:
            return jsonify({
                "success": False,
                "message": "Token tidak valid atau telah dinonaktifkan.",
                "data": None
            }), 401

        try:
            payload = jwt.decode(
                token,
                get_jwt_secret(),
                algorithms=["HS256"],
                options={"require": ["exp", "user_id"]}
            )
            current_user_id = payload.get("user_id")
            if type(current_user_id) is not int or current_user_id <= 0:
                return jsonify({
                    "success": False,
                    "message": "Payload token tidak valid.",
                    "data": None
                }), 401
        except jwt.ExpiredSignatureError:
            return jsonify({
                "success": False,
                "message": "Sesi telah berakhir (token kedaluwarsa).",
                "data": None
            }), 401
        except jwt.InvalidTokenError:
            return jsonify({
                "success": False,
                "message": "Token tidak valid.",
                "data": None
            }), 401

        # Pastikan user masih terdaftar di database
        user = get_db().execute(
            "SELECT id FROM users WHERE id = ?", (current_user_id,)
        ).fetchone()
        if not user:
            return jsonify({
                "success": False,
                "message": "Pengguna tidak ditemukan atau tidak aktif.",
                "data": None
            }), 401

        return f(current_user_id=current_user_id, token=token, *args, **kwargs)

    return decorated
