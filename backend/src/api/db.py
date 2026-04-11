"""Shared DB helpers for RainTwin FastAPI routes."""

from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Any, Dict, Iterator, Optional

import psycopg2
from psycopg2.extras import RealDictCursor


@contextmanager
def get_db_cursor() -> Iterator[psycopg2.extensions.cursor]:
    """Yield a dict-like cursor for one request-scoped DB operation."""
    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        raise RuntimeError("SUPABASE_DB_URL is missing in environment.")

    connection = psycopg2.connect(db_url)
    try:
        with connection.cursor(cursor_factory=RealDictCursor) as cursor:
            yield cursor
    finally:
        connection.close()


def fetch_final_building_row(building_id: int) -> Optional[Dict[str, Any]]:
    """Fetch one row from final_building_features by building_id."""
    with get_db_cursor() as cursor:
        cursor.execute(
            """
            SELECT *
            FROM final_building_features
            WHERE building_id = %s
            """,
            (building_id,),
        )
        row = cursor.fetchone()
        return dict(row) if row else None
