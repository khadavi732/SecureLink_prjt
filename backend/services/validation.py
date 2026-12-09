"""Validasi request JSON dan error aman yang mengikuti kontrak API tim."""

from flask import request


class ApiError(ValueError):
    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def json_object(optional=False):
    if optional and not request.get_data():
        return {}
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        raise ApiError("Body harus berupa objek JSON yang valid.")
    return body


def only_fields(body, allowed):
    if set(body) - set(allowed):
        raise ApiError("Body berisi field yang tidak diizinkan.")


def text_field(body, field, maximum, required=True, strip=True):
    if field not in body:
        if required:
            raise ApiError(f"Field {field} wajib diisi.")
        return ""
    value = body[field]
    if not isinstance(value, str):
        raise ApiError(f"Field {field} harus berupa teks.")
    if strip:
        value = value.strip()
    if (required and not value) or len(value) > maximum or "\x00" in value:
        raise ApiError(f"Field {field} kosong atau melebihi batas {maximum} karakter.")
    return value
