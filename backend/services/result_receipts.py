"""Bukti bertanda tangan agar status riwayat tidak hanya dipercaya dari klien."""

from flask import current_app
from itsdangerous import BadData, SignatureExpired, URLSafeTimedSerializer

from services.validation import ApiError

RECEIPT_MAX_AGE = 3600


def _serializer():
    return URLSafeTimedSerializer(
        current_app.config["JWT_SECRET"], salt="securelink-simulation-result-v1"
    )


def issue_receipt(user_id, scenario_type, result_status):
    # Hanya metadata publik: tidak ada private key, shared secret, atau session key.
    return _serializer().dumps({
        "user_id": user_id,
        "scenario_type": scenario_type,
        "result_status": result_status,
    })


def verify_receipt(receipt, user_id, scenario_type, result_status):
    try:
        payload = _serializer().loads(receipt, max_age=RECEIPT_MAX_AGE)
    except SignatureExpired:
        raise ApiError("Bukti hasil kedaluwarsa; jalankan simulasi kembali.") from None
    except BadData:
        raise ApiError("Bukti hasil simulasi tidak valid.") from None

    if not isinstance(payload, dict):
        raise ApiError("Bukti hasil simulasi tidak valid.")
    if payload.get("user_id") != user_id:
        raise ApiError("Bukti hasil bukan milik pengguna aktif.", 403)
    if (
        payload.get("scenario_type") != scenario_type
        or payload.get("result_status") != result_status
    ):
        raise ApiError("Jenis atau status riwayat tidak sesuai hasil backend.")
