"""
SmartHouse AI — ML inference service.
Loads pre-trained models and provides prediction functions.
"""

import os
import numpy as np
import joblib
from typing import Optional

_BUY_MODEL = None
_RENT_MODEL = None

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "ml")


def _load_buy_model():
    global _BUY_MODEL
    if _BUY_MODEL is None:
        path = os.path.join(MODELS_DIR, "buying_model.pkl")
        if not os.path.exists(path):
            raise FileNotFoundError(
                f"Buying model not found at {path}. "
                "Run: python backend/ml/train_buying_model.py"
            )
        _BUY_MODEL = joblib.load(path)
    return _BUY_MODEL


def _load_rent_model():
    global _RENT_MODEL
    if _RENT_MODEL is None:
        path = os.path.join(MODELS_DIR, "rental_model.pkl")
        if not os.path.exists(path):
            raise FileNotFoundError(
                f"Rental model not found at {path}. "
                "Run: python backend/ml/train_rental_model.py"
            )
        _RENT_MODEL = joblib.load(path)
    return _RENT_MODEL


def predict_buy_price(data: dict) -> dict:
    """
    data keys: bedrooms, bathrooms, area, floors, garage, age,
               d_school, d_hospital, d_metro, d_mall, city, ptype
    """
    import pandas as pd
    bundle = _load_buy_model()
    model = bundle["model"]
    metrics = bundle["metrics"]
    best = bundle["best"]

    df = pd.DataFrame([{
        "bedrooms": int(data["bedrooms"]),
        "bathrooms": int(data["bathrooms"]),
        "area": float(data["area"]),
        "floors": int(data["floors"]),
        "garage": int(data["garage"]),
        "age": int(data["age"]),
        "d_school": float(data["d_school"]),
        "d_hospital": float(data["d_hospital"]),
        "d_metro": float(data["d_metro"]),
        "d_mall": float(data["d_mall"]),
        "city": data["city"],
        "ptype": data["ptype"],
    }])

    price = float(model.predict(df)[0])
    price = max(500_000, price)

    best_r2 = metrics[best]["r2"]
    confidence = round(min(96, best_r2 * 100), 1)
    spread = max(0.05, 1 - best_r2)
    low = max(400_000, price * (1 - spread))
    high = price * (1 + spread)

    return {
        "predicted_price": round(price, 2),
        "confidence": confidence,
        "price_low": round(low, 2),
        "price_high": round(high, 2),
        "model_name": best,
        "metrics": metrics,
    }


def predict_rent_price(data: dict) -> dict:
    """
    data keys: bedrooms, bathrooms, area, furnished, parking,
               age, floor, city, d_metro, ptype
    """
    import pandas as pd
    bundle = _load_rent_model()
    model = bundle["model"]
    metrics = bundle["metrics"]
    best = bundle["best"]

    df = pd.DataFrame([{
        "bedrooms": int(data["bedrooms"]),
        "bathrooms": int(data["bathrooms"]),
        "area": float(data["area"]),
        "age": int(data["age"]),
        "floor": int(data["floor"]),
        "parking": int(bool(data["parking"])),
        "d_metro": float(data["d_metro"]),
        "city": data["city"],
        "furnished": data["furnished"],
        "ptype": data["ptype"],
    }])

    rent = float(model.predict(df)[0])
    rent = max(3000, rent)

    best_r2 = metrics[best]["r2"]
    confidence = round(min(94, best_r2 * 100), 1)
    spread = max(0.08, 1 - best_r2)
    low = max(2500, rent * (1 - spread))
    high = rent * (1 + spread)

    # Rental demand score
    city_demand = {
        "Mumbai": 88, "Delhi": 82, "Gurgaon": 85, "Bangalore": 87,
        "Hyderabad": 78, "Pune": 74, "Noida": 72, "Chennai": 70,
        "Kolkata": 62, "Ahmedabad": 58,
    }
    metro_boost = 8 if float(data["d_metro"]) < 1.5 else 3 if float(data["d_metro"]) < 3 else -4
    rental_demand = min(100, max(30, city_demand.get(data["city"], 65) + metro_boost))

    # Rental yield = annual rent / estimated property price
    est_property_price = rent * 240
    rental_yield = round((rent * 12) / est_property_price * 100, 2)

    return {
        "predicted_rent": round(rent, 2),
        "confidence": confidence,
        "rent_low": round(low, 2),
        "rent_high": round(high, 2),
        "rental_demand": rental_demand,
        "rental_yield": rental_yield,
        "model_name": best,
    }
