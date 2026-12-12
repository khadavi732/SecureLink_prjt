from functools import wraps
from flask import request, jsonify, current_app
import jwt

# Menyimpan daftar token yang sudah logout (blocklist)
TOKEN_BLOCKLIST = set()

def get_jwt_secret():
    return current_app.config["JWT_SECRET"]

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not auth_header or not auth_header.startswith("Bearer "):
            return jsonify({
                "success": False,
                "message": "Token autentikasi tidak ditemukan atau format salah.",
                "data": None
            }), 401

        token = auth_header.split(" ")[1].strip()

        if token in TOKEN_BLOCKLIST:
            return jsonify({
                "success": False,
                "message": "Token sudah tidak berlaku (telah logout).",
                "data": None
            }), 401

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

        return f(current_user_id=current_user_id, token=token, *args, **kwargs)

    return decorated
