"""Pemeriksaan user database setelah identitas diverifikasi middleware Fauzan."""

from models.users import get_user_by_id
from services.validation import ApiError


def require_existing_user(current_user_id):
    if type(current_user_id) is not int or current_user_id <= 0:
        raise ApiError("Identitas pengguna tidak valid.", 401)
    if get_user_by_id(current_user_id) is None:
        raise ApiError("Sesi tidak memiliki pengguna aktif.", 401)
