"""
SmartHouse AI — Rental Price Model Training Pipeline
Separate model from buying — uses rental-specific features.
Trains Linear Regression, Random Forest, XGBoost
Saves as rental_model.pkl
"""

import numpy as np
import pandas as pd
import joblib
import os
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from xgboost import XGBRegressor

RANDOM_STATE = 42
TEST_SIZE = 0.2
MODEL_PATH = os.path.join(os.path.dirname(__file__), "rental_model.pkl")

CITIES = [
    "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune",
    "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida",
]
FURNISHED_TYPES = ["Unfurnished", "Semi Furnished", "Fully Furnished"]
PROPERTY_TYPES = ["Apartment", "Villa", "Independent House", "Commercial Property"]

CITY_RENT_BASE = {
    "Mumbai": 85, "Delhi": 55, "Gurgaon": 62, "Bangalore": 58,
    "Hyderabad": 42, "Pune": 38, "Noida": 40, "Chennai": 36,
    "Kolkata": 28, "Ahmedabad": 24,
}
FURNISHED_MULT = {"Unfurnished": 1.0, "Semi Furnished": 1.2, "Fully Furnished": 1.45}
PTYPE_MULT = {
    "Apartment": 1.0, "Villa": 1.35, "Independent House": 1.15, "Commercial Property": 1.5,
}


def generate_dataset(n: int = 6000) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)
    cities = rng.choice(CITIES, size=n)
    furnished = rng.choice(FURNISHED_TYPES, size=n)
    ptypes = rng.choice(PROPERTY_TYPES, size=n)

    bedrooms = rng.integers(1, 6, size=n)
    bathrooms = np.clip(bedrooms + rng.integers(0, 2, size=n), 1, 8)
    area = (bedrooms * 250 + rng.normal(150, 100, n)).clip(200, 8000).astype(int)
    age = rng.integers(0, 30, size=n)
    floor = rng.integers(0, 25, size=n)
    parking = rng.choice([0, 1], size=n, p=[0.35, 0.65])
    d_metro = rng.uniform(0.3, 18, n)

    rents = []
    for i in range(n):
        base_rate = CITY_RENT_BASE[cities[i]]
        rent = base_rate * area[i]
        rent *= FURNISHED_MULT[furnished[i]]
        rent *= PTYPE_MULT[ptypes[i]]
        rent += bedrooms[i] * 2500
        rent += parking[i] * 1800
        rent -= age[i] * 150
        rent += floor[i] * 100
        if d_metro[i] < 1.5:
            rent *= 1.18
        elif d_metro[i] < 3:
            rent *= 1.06
        elif d_metro[i] > 8:
            rent *= 0.92
        noise = rng.normal(1.0, 0.07)
        rents.append(max(3000, rent * noise))

    return pd.DataFrame({
        "bedrooms": bedrooms, "bathrooms": bathrooms, "area": area,
        "age": age, "floor": floor, "parking": parking, "d_metro": d_metro,
        "city": cities, "furnished": furnished, "ptype": ptypes, "rent": rents,
    })


def train():
    print("Generating rental dataset...")
    df = generate_dataset(6000)

    X = df.drop(columns=["rent"])
    y = df["rent"]

    num_features = ["bedrooms", "bathrooms", "area", "age", "floor", "parking", "d_metro"]
    cat_features = ["city", "furnished", "ptype"]

    preprocessor = ColumnTransformer([
        ("num", "passthrough", num_features),
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_features),
    ])

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )

    models = {
        "LinearRegression": LinearRegression(),
        "RandomForest": RandomForestRegressor(n_estimators=200, n_jobs=-1, random_state=RANDOM_STATE),
        "XGBoost": XGBRegressor(n_estimators=200, max_depth=5, learning_rate=0.08,
                                n_jobs=-1, random_state=RANDOM_STATE, verbosity=0),
    }

    results = {}
    best_model_name = None
    best_r2 = -np.inf
    best_pipeline = None

    for name, model in models.items():
        print(f"Training {name}...")
        pipe = Pipeline([("pre", preprocessor), ("model", model)])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        r2 = r2_score(y_test, y_pred)
        mae = mean_absolute_error(y_test, y_pred)
        rmse = np.sqrt(mean_squared_error(y_test, y_pred))

        results[name] = {"r2": round(r2, 4), "mae": round(mae, 2), "rmse": round(rmse, 2)}
        print(f"  R²={r2:.4f}  MAE=₹{mae:,.0f}  RMSE=₹{rmse:,.0f}")

        if r2 > best_r2:
            best_r2 = r2
            best_model_name = name
            best_pipeline = pipe

    print(f"\nBest model: {best_model_name} (R²={best_r2:.4f})")
    joblib.dump({
        "model": best_pipeline,
        "best": best_model_name,
        "metrics": results,
        "features": num_features + cat_features,
    }, MODEL_PATH)
    print(f"Saved to {MODEL_PATH}")


if __name__ == "__main__":
    train()
