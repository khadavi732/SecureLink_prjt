"""Flask application factory. Jalankan dari backend: flask --app app run."""

import os
import sqlite3
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

import database
from crypto import generate_identity_keypair
from routes.auth import auth_bp
from routes.history import history_bp
from routes.simulations import simulations_bp
from services.validation import ApiError

BACKEND_DIR = Path(__file__).resolve().parent


def create_app(test_config=None):
    load_dotenv(BACKEND_DIR / ".env")
    app = Flask(__name__)
    app.config.from_mapping(
        DATABASE=os.getenv("DATABASE_PATH") or str(BACKEND_DIR / "instance" / "securelink.sqlite3"),
        JWT_SECRET=os.getenv("JWT_SECRET", ""),
        MAX_CONTENT_LENGTH=16 * 1024,
        CORS_ORIGINS=[origin.strip() for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",") if origin.strip()],
    )
    if test_config is not None:
        app.config.update(test_config)
    secret = app.config["JWT_SECRET"]
    if not isinstance(secret, str) or len(secret.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET wajib diisi minimal 32 byte melalui environment atau backend/.env.")
    if "*" in app.config["CORS_ORIGINS"]:
        raise RuntimeError("CORS_ORIGINS harus berupa daftar origin eksplisit, bukan wildcard.")

    database.init_app(app)
    with app.app_context():
        database.init_db()
    # Kunci identitas demo dibuat sebelum request; public key dipercaya secara lokal.
    # Fingerprint berubah jika proses restart. Kunci ini tidak dikirim ke frontend.
    app.extensions["bob_identity"] = generate_identity_keypair()
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
         allow_headers=["Content-Type", "Authorization"], methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
    app.register_blueprint(auth_bp)
    app.register_blueprint(history_bp)
    app.register_blueprint(simulations_bp)

    @app.get("/api/health")
    def health():
        database.get_db().execute("SELECT 1")
        return jsonify(success=True, message="Backend siap.", data={"status": "ok", "database": "ok"})

    @app.errorhandler(ApiError)
    def validation_error(error):
        return jsonify(success=False, message=error.message, data=None), error.status_code

    @app.errorhandler(HTTPException)
    def http_error(error):
        messages = {404: "Endpoint tidak ditemukan.", 405: "Method tidak diizinkan.",
                    413: "Body request terlalu besar.", 400: "Request tidak valid."}
        return jsonify(success=False, message=messages.get(error.code, "Request ditolak."), data=None), error.code

    @app.errorhandler(sqlite3.Error)
    def database_error(error):
        app.logger.error("Operasi database gagal (%s).", type(error).__name__)
        return jsonify(success=False, message="Operasi database gagal.", data=None), 500

    @app.errorhandler(Exception)
    def internal_error(error):
        # Jangan memasukkan request, token, atau material kriptografi ke log/error.
        app.logger.error("Operasi backend gagal (%s).", type(error).__name__)
        return jsonify(success=False, message="Terjadi kesalahan internal.", data=None), 500

    return app
