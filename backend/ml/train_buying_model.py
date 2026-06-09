"""
SmartHouse AI — Buying Price Model Training Pipeline
Trains Linear Regression, Random Forest, Gradient Boosting, XGBoost
Automatically selects best R² and saves as buying_model.pkl
"""

import numpy as np
import pandas as pd
import joblib
import os
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from xgboost import XGBRegressor

# ─── Configuration ───────────────────────────────────────
RANDOM_STATE = 42
TEST_SIZE = 0.2
MODEL_PATH = os.path.join(os.path.dirname(__file__), "buying_model.pkl")

CITIES = [
    "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune",
    "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida",
]
PROPERTY_TYPES = ["Apartment", "Villa", "Independent House", "Commercial Property"]

# City base price per sq ft (approximate INR)
CITY_BASE_PRICE = {
    "Mumbai": 18000, "Gurgaon": 14000, "Delhi": 12000, "Bangalore": 9500,
    "Hyderabad": 7500, "Pune": 7000, "Noida": 7200, "Chennai": 6500,
    "Kolkata": 5500, "Ahmedabad": 4800,
}
PTYPE_MULT = {
    "Apartment": 1.0, "Villa": 1.45, "Independent House": 1.2, "Commercial Property": 1.35,
}


# ─── Synthetic Dataset Generation ────────────────────────
def generate_dataset(n: int = 8000) -> pd.DataFrame:
    """Generate realistic synthetic Indian property data."""
    rng = np.random.default_rng(RANDOM_STATE)
    cities = rng.choice(CITIES, size=n)
    ptypes = rng.choice(PROPERTY_TYPES, size=n)

    bedrooms = rng.integers(1, 8, size=n)
    bathrooms = np.clip(bedrooms + rng.integers(-1, 2, size=n), 1, 10)
    area = (bedrooms * 300 + rng.normal(200, 150, n)).clip(300, 15000).astype(int)
    floors = rng.integers(1, 30, size=n)
    garage = rng.integers(0, 4, size=n)
    age = rng.integers(0, 40, size=n)
    d_school = rng.uniform(0.2, 10, n)
    d_hospital = rng.uniform(0.5, 15, n)
    d_metro = rng.uniform(0.3, 20, n)
    d_mall = rng.uniform(0.5, 15, n)

    prices = []
    for i in range(n):
        base = CITY_BASE_PRICE[cities[i]] * area[i]
        base *= PTYPE_MULT[ptypes[i]]
        base += bedrooms[i] * 200000 + bathrooms[i] * 80000
        base += garage[i] * 150000
        base -= age[i] * 20000
        base -= d_metro[i] * 100000
        base -= d_school[i] * 30000
        base += floors[i] * 5000
        noise = rng.normal(1.0, 0.08)
        prices.append(max(500000, base * noise))

    return pd.DataFrame({
        "bedrooms": bedrooms, "bathrooms": bathrooms, "area": area,
        "floors": floors, "garage": garage, "age": age,
        "d_school": d_school, "d_hospital": d_hospital,
        "d_metro": d_metro, "d_mall": d_mall,
        "city": cities, "ptype": ptypes, "price": prices,
    })


# ─── Training ─────────────────────────────────────────────
def train():
    print("Generating dataset...")
    df = generate_dataset(8000)

    X = df.drop(columns=["price"])
    y = df["price"]

    num_features = ["bedrooms", "bathrooms", "area", "floors", "garage", "age",
                    "d_school", "d_hospital", "d_metro", "d_mall"]
    cat_features = ["city", "ptype"]

    preprocessor = ColumnTransformer([
        ("num", "passthrough", num_features),
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_features),
    ])

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE
    )

    models = {
        "LinearRegression": LinearRegression(),
        "RandomForest": RandomForestRegressor(n_estimators=300, n_jobs=-1, random_state=RANDOM_STATE),
        "GradientBoosting": GradientBoostingRegressor(n_estimators=200, max_depth=5, random_state=RANDOM_STATE),
        "XGBoost": XGBRegressor(n_estimators=300, max_depth=6, learning_rate=0.05,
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
