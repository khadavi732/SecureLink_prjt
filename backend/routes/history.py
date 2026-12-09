from flask import Blueprint, jsonify, request

from middleware.auth_middleware import token_required
from models import history
from services.auth_context import require_existing_user
from services.result_receipts import verify_receipt
from services.validation import ApiError, json_object, only_fields, text_field

history_bp = Blueprint("history", __name__, url_prefix="/api/simulations")


def _pagination_value(name, default, minimum, maximum):
    try:
        value = int(request.args.get(name, default))
    except (ValueError, TypeError):
        raise ApiError(f"Parameter {name} harus berupa bilangan bulat.") from None
    if not minimum <= value <= maximum:
        raise ApiError(f"Parameter {name} di luar batas yang diizinkan.")
    return value


def _not_found():
    # Tidak membedakan ID yang tidak ada dengan ID milik pengguna lain.
    raise ApiError("Riwayat tidak ditemukan.", 404)


@history_bp.route("", methods=["GET"])
@token_required
def list_simulations(current_user_id, token):
    require_existing_user(current_user_id)
    limit = _pagination_value("limit", 50, 1, 100)
    offset = _pagination_value("offset", 0, 0, 2_147_483_647)
    items, total = history.list_history(current_user_id, limit, offset)
    return jsonify(success=True, message="Riwayat berhasil diambil.", data={
        "items": items, "total": total, "limit": limit, "offset": offset,
    })


@history_bp.route("", methods=["POST"])
@token_required
def save_simulation(current_user_id, token):
    require_existing_user(current_user_id)
    body = json_object()
    only_fields(body, {"title", "scenario_type", "result_status", "notes", "result_receipt"})
    title = text_field(body, "title", 120)
    notes = text_field(body, "notes", 2000, required=False, strip=False)
    scenario_type = text_field(body, "scenario_type", 30)
    result_status = text_field(body, "result_status", 40)
    receipt = text_field(body, "result_receipt", 2048)
    if scenario_type not in {"handshake", "mitm"}:
        raise ApiError("scenario_type harus handshake atau mitm.")
    if result_status not in {"secure_channel_established", "handshake_aborted"}:
        raise ApiError("result_status tidak dikenal.")
    verify_receipt(receipt, current_user_id, scenario_type, result_status)
    item = history.create_history(current_user_id, title, scenario_type, result_status, notes)
    return jsonify(success=True, message="Riwayat berhasil disimpan.", data=item), 201


@history_bp.route("/<int:simulation_id>", methods=["GET"])
@token_required
def simulation_detail(current_user_id, token, simulation_id):
    require_existing_user(current_user_id)
    item = history.get_history(simulation_id, current_user_id)
    if item is None:
        _not_found()
    return jsonify(success=True, message="Detail riwayat berhasil diambil.", data=item)


@history_bp.route("/<int:simulation_id>", methods=["PUT", "PATCH"])
@token_required
def edit_simulation(current_user_id, token, simulation_id):
    require_existing_user(current_user_id)
    body = json_object()
    only_fields(body, {"title", "notes"})
    if not body:
        raise ApiError("Isi title atau notes yang ingin diubah.")
    changes = {}
    if "title" in body:
        changes["title"] = text_field(body, "title", 120)
    if "notes" in body:
        changes["notes"] = text_field(body, "notes", 2000, required=False, strip=False)
    item = history.update_history(simulation_id, current_user_id, changes)
    if item is None:
        _not_found()
    return jsonify(success=True, message="Riwayat berhasil diperbarui.", data=item)


@history_bp.route("/<int:simulation_id>", methods=["DELETE"])
@token_required
def remove_simulation(current_user_id, token, simulation_id):
    require_existing_user(current_user_id)
    if not history.delete_history(simulation_id, current_user_id):
        _not_found()
    return jsonify(success=True, message="Riwayat berhasil dihapus.", data=None)
