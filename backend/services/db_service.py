"""
SmartHouse AI — Database service (PostgreSQL via psycopg2).
"""

import os
import psycopg2
import psycopg2.extras
from contextlib import contextmanager
from typing import Generator

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/smarthouseai")


@contextmanager
def get_conn() -> Generator:
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def save_buy_prediction(user_id: str, input_data: dict, result: dict) -> str:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO predictions
                  (user_id, input, predicted_price, confidence, price_low, price_high, model_name)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                user_id,
                psycopg2.extras.Json(input_data),
                result["predicted_price"],
                result["confidence"],
                result["price_low"],
                result["price_high"],
                result["model_name"],
            ))
            row = cur.fetchone()
            return str(row["id"])


def save_rent_prediction(user_id: str, input_data: dict, result: dict) -> str:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO rent_predictions
                  (user_id, input, predicted_rent, confidence, rent_low, rent_high,
                   rental_demand, rental_yield, model_name)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                user_id,
                psycopg2.extras.Json(input_data),
                result["predicted_rent"],
                result["confidence"],
                result["rent_low"],
                result["rent_high"],
                result["rental_demand"],
                result["rental_yield"],
                result["model_name"],
            ))
            row = cur.fetchone()
            return str(row["id"])


def list_buy_predictions(user_id: str, limit: int = 50) -> list:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT * FROM predictions
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT %s
            """, (user_id, limit))
            return [dict(row) for row in cur.fetchall()]


def list_rent_predictions(user_id: str, limit: int = 50) -> list:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT * FROM rent_predictions
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT %s
            """, (user_id, limit))
            return [dict(row) for row in cur.fetchall()]


def delete_buy_prediction(prediction_id: str, user_id: str) -> bool:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM predictions WHERE id = %s AND user_id = %s",
                (prediction_id, user_id),
            )
            return cur.rowcount > 0


def delete_rent_prediction(prediction_id: str, user_id: str) -> bool:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM rent_predictions WHERE id = %s AND user_id = %s",
                (prediction_id, user_id),
            )
            return cur.rowcount > 0


def get_dashboard_stats(user_id: str) -> dict:
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                  COUNT(*) AS total_buy,
                  AVG(predicted_price) AS avg_buy_price,
                  MAX(predicted_price) AS max_buy_price,
                  COUNT(*) FILTER (WHERE saved = TRUE) AS saved_buy
                FROM predictions WHERE user_id = %s
            """, (user_id,))
            buy_stats = dict(cur.fetchone())

            cur.execute("""
                SELECT
                  COUNT(*) AS total_rent,
                  AVG(predicted_rent) AS avg_rent,
                  AVG(rental_yield) AS avg_yield,
                  AVG(rental_demand) AS avg_demand
                FROM rent_predictions WHERE user_id = %s
            """, (user_id,))
            rent_stats = dict(cur.fetchone())

            return {"buy": buy_stats, "rent": rent_stats}
