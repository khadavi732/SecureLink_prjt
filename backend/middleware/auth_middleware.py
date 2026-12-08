import os
from functools import wraps
from flask import request, jsonify
import jwt

# Menyimpan daftar token yang sudah logout (blocklist sementara)
TOKEN_BLOCKLIST = set()

def get_jwt_secret():
    return os.getenv("JWT_SECRET", "dev_secret_key_change_in_env")

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        # 1. Cek apakah header Authorization ada dan berformat 'Bearer <token>'
        if not auth_header or not auth_header.startswith("Bearer "):
            return jsonify({
                "success": False,
                "message": "Token autentikasi tidak ditemukan atau format salah.",
                "data": None
            }), 401

        token = auth_header.split(" ")[1].strip()

        # 2. Cek apakah token sudah di-logout (ada di blocklist)
        if token in TOKEN_BLOCKLIST:
            return jsonify({
                "success": False,
                "message": "Token sudah tidak berlaku (telah logout).",
                "data": None
            }), 401

        # 3. Validasi tanda tangan & masa berlaku token JWT
        try:
            payload = jwt.decode(token, get_jwt_secret(), algorithms=["HS256"])
            current_user_id = payload.get("user_id")
            if not current_user_id:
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

        # Kirim user_id dan token aktif ke fungsi endpoint yang diproteksi
        return f(current_user_id=current_user_id, token=token, *args, **kwargs)

    return decorated
