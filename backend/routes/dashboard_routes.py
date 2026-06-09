"""
SmartHouse AI — Dashboard analytics route.
GET /api/dashboard
"""

from flask import Blueprint, request, jsonify

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/dashboard", methods=["GET"])
def api_dashboard():
    user_id = request.headers.get("X-User-Id")
    if not user_id:
        return jsonify({"error": "X-User-Id header required"}), 401

    try:
        from services.db_service import get_dashboard_stats
        stats = get_dashboard_stats(user_id)
        return jsonify({"ok": True, "data": stats})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
