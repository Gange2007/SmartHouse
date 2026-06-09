"""
SmartHouse AI — Prediction API routes.
POST /api/predict-buy
POST /api/predict-rent
POST /api/save-property
"""

from flask import Blueprint, request, jsonify
from services.ml_service import predict_buy_price, predict_rent_price

predict_bp = Blueprint("predict", __name__)

REQUIRED_BUY = ["bedrooms", "bathrooms", "area", "floors", "garage", "age",
                "d_school", "d_hospital", "d_metro", "d_mall", "city", "ptype"]
REQUIRED_RENT = ["bedrooms", "bathrooms", "area", "furnished", "parking",
                 "age", "floor", "city", "d_metro", "ptype"]

VALID_CITIES = [
    "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune",
    "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida",
]
VALID_PTYPES = ["Apartment", "Villa", "Independent House", "Commercial Property"]
VALID_FURNISHED = ["Unfurnished", "Semi Furnished", "Fully Furnished"]


@predict_bp.route("/predict-buy", methods=["POST"])
def api_predict_buy():
    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "Request body required"}), 400

    missing = [k for k in REQUIRED_BUY if k not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 422

    if data["city"] not in VALID_CITIES:
        return jsonify({"error": f"Invalid city. Choose from: {VALID_CITIES}"}), 422
    if data["ptype"] not in VALID_PTYPES:
        return jsonify({"error": f"Invalid ptype. Choose from: {VALID_PTYPES}"}), 422

    try:
        result = predict_buy_price(data)
        return jsonify({"ok": True, "data": result})
    except FileNotFoundError as e:
        return jsonify({"error": str(e), "hint": "Train the model first"}), 503
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@predict_bp.route("/predict-rent", methods=["POST"])
def api_predict_rent():
    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "Request body required"}), 400

    missing = [k for k in REQUIRED_RENT if k not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 422

    if data["city"] not in VALID_CITIES:
        return jsonify({"error": f"Invalid city. Choose from: {VALID_CITIES}"}), 422
    if data["furnished"] not in VALID_FURNISHED:
        return jsonify({"error": f"Invalid furnished. Choose from: {VALID_FURNISHED}"}), 422

    try:
        result = predict_rent_price(data)
        return jsonify({"ok": True, "data": result})
    except FileNotFoundError as e:
        return jsonify({"error": str(e), "hint": "Train the model first"}), 503
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@predict_bp.route("/save-property", methods=["POST"])
def api_save_property():
    """Save a property with user context (JWT auth expected in production)."""
    data = request.get_json(force=True)
    # In production: validate JWT from Authorization header
    # For now, return success for demo
    return jsonify({"ok": True, "message": "Property save should go through Supabase client directly."})
