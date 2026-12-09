from flask import Blueprint, current_app, jsonify

from middleware.auth_middleware import token_required
from services.auth_context import require_existing_user
from services.result_receipts import issue_receipt
from services.simulation import run_simulation
from services.validation import ApiError, json_object, only_fields

simulations_bp = Blueprint("simulate", __name__, url_prefix="/api/simulate")


def _simulate(current_user_id, scenario, attack_type="public_key"):
    result = run_simulation(scenario, current_app.extensions["bob_identity"], attack_type)
    result["result_receipt"] = issue_receipt(current_user_id, result["scenario"], result["status"])
    # success berarti request berhasil diproses; MITM yang ditolak tetap HTTP 200.
    return jsonify(success=True, message="Simulasi selesai dijalankan.", data=result)


@simulations_bp.route("/handshake", methods=["POST"])
@token_required
def handshake(current_user_id, token):
    require_existing_user(current_user_id)
    body = json_object(optional=True)
    only_fields(body, set())
    return _simulate(current_user_id, "handshake")


@simulations_bp.route("/mitm", methods=["POST"])
@token_required
def mitm(current_user_id, token):
    require_existing_user(current_user_id)
    body = json_object(optional=True)
    only_fields(body, {"attack_type"})
    attack_type = body.get("attack_type", "public_key")
    if not isinstance(attack_type, str) or attack_type not in {"public_key", "transcript"}:
        raise ApiError("attack_type harus public_key atau transcript.")
    return _simulate(current_user_id, "mitm", attack_type)
