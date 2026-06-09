"""
SmartHouse AI — History & prediction management routes.
GET  /api/history
DELETE /api/predictions/<id>
"""

from flask import Blueprint, request, jsonify

history_bp = Blueprint("history", __name__)


@history_bp.route("/history", methods=["GET"])
def api_history():
    """
    Returns prediction history for authenticated user.
    In production: extract user_id from JWT token.
    When using Supabase, history is fetched directly from the frontend using Supabase client.
    This endpoint is available for non-Supabase PostgreSQL setups.
    """
    user_id = request.headers.get("X-User-Id")
    if not user_id:
        return jsonify({"error": "X-User-Id header required"}), 401

    try:
        from services.db_service import list_buy_predictions, list_rent_predictions
        buy = list_buy_predictions(user_id)
        rent = list_rent_predictions(user_id)
        return jsonify({"ok": True, "buy_predictions": buy, "rent_predictions": rent})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@history_bp.route("/predictions/<prediction_id>", methods=["DELETE"])
def api_delete_prediction(prediction_id: str):
    user_id = request.headers.get("X-User-Id")
    if not user_id:
        return jsonify({"error": "X-User-Id header required"}), 401

    ptype = request.args.get("type", "buy")
    try:
        from services.db_service import delete_buy_prediction, delete_rent_prediction
        if ptype == "rent":
            ok = delete_rent_prediction(prediction_id, user_id)
        else:
            ok = delete_buy_prediction(prediction_id, user_id)
        return jsonify({"ok": ok})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
