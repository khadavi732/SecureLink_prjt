"""Penyimpanan user bersama untuk modul autentikasi dan pemilik riwayat."""

from database import get_db


def get_user_by_id(user_id):
    return get_db().execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


def get_user_by_email(email):
    return get_db().execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()


def create_user(name, email, password_hash):
    connection = get_db()
    with connection:
        cursor = connection.execute(
            "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
            (name, email, password_hash),
        )
    return get_user_by_id(cursor.lastrowid)


def public_user(user):
    """Whitelist field respons; password_hash tidak pernah ikut dikirim."""
    return {field: user[field] for field in ("id", "name", "email", "created_at")}
