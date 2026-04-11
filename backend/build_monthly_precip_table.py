import argparse
import json
import os
import time
from collections import defaultdict
from datetime import date
from urllib.parse import quote, urlparse

import psycopg2
import requests
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("SUPABASE_DB_URL")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
OPEN_METEO_ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
START_DATE = date(2025, 4, 1)
REQUEST_TIMEOUT_SECONDS = 30
MAX_RETRIES = 3
RETRY_BACKOFF_SECONDS = 1.5

OUTPUT_TABLE_DDL = """
CREATE TABLE IF NOT EXISTS building_precip_monthly (
    id SERIAL PRIMARY KEY,
    building_target_id INTEGER NOT NULL UNIQUE REFERENCES building_targets(id) ON DELETE CASCADE,
    monthly_precip_min_avg_max JSONB NOT NULL
);
"""


def _masked_db_url(db_url):
    try:
        parsed = urlparse(db_url)
        user = parsed.username or "<missing-user>"
        host = parsed.hostname or "<missing-host>"
        port = parsed.port or "<missing-port>"
        dbname = parsed.path.lstrip("/") or "<missing-db>"
        return f"postgresql://{user}:***@{host}:{port}/{dbname}"
    except Exception:
        return "<invalid-url>"


def _connect_supabase():
    if not DB_URL:
        raise RuntimeError("Please set SUPABASE_DB_URL in your .env file")

    try:
        return psycopg2.connect(DB_URL, connect_timeout=10)
    except psycopg2.OperationalError as e:
        err_msg = str(e)
        parsed = urlparse(DB_URL)

        print("Connection preflight failed.")
        print(f"SUPABASE_DB_URL (masked): {_masked_db_url(DB_URL)}")

        if "Tenant or user not found" in err_msg:
            print("The Supabase pooler could not map your tenant/user.")
            print("Copy the exact DB connection string from Supabase Dashboard > Project Settings > Database > Connection string.")
            print("Do not hand-edit the pooler host, username, or project ref.")
            print(f"Parsed username: {parsed.username}")
            print(f"Parsed host: {parsed.hostname}")
            print("If your DB password has reserved URL characters (for example @, /, :, #, ?), URL-encode it.")
            if parsed.password:
                print(f"URL-encoded password example: {quote(parsed.password, safe='')}")
        elif "password authentication failed" in err_msg:
            print("The DB password appears incorrect. Reset your Supabase DB password and update SUPABASE_DB_URL.")
        elif "could not translate host name" in err_msg:
            print("The DB host is not resolvable from this machine. Verify the host in your connection string.")

        raise


def _rest_headers():
    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for REST fallback mode")

    return {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
    }


def _fetch_building_rows_rest(limit=None):
    headers = _rest_headers()
    rows = []
    offset = 0
    page_size = 1000

    with requests.Session() as session:
        while True:
            params = {
                "select": "id,latitude,longitude",
                "latitude": "not.is.null",
                "longitude": "not.is.null",
                "order": "id.asc",
                "limit": str(page_size),
                "offset": str(offset),
            }
            response = session.get(f"{SUPABASE_URL}/rest/v1/building_targets", headers=headers, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
            response.raise_for_status()

            page_rows = response.json()
            if not page_rows:
                break

            for row in page_rows:
                rows.append((row["id"], float(row["latitude"]), float(row["longitude"])))
                if limit is not None and len(rows) >= limit:
                    return rows

            offset += page_size

    return rows


def _upsert_results_rest(payload_rows):
    headers = _rest_headers()
    headers["Prefer"] = "resolution=merge-duplicates,return=minimal"

    chunk_size = 500
    with requests.Session() as session:
        for i in range(0, len(payload_rows), chunk_size):
            chunk = payload_rows[i : i + chunk_size]
            body = [
                {
                    "building_target_id": building_id,
                    "monthly_precip_min_avg_max": monthly_stats,
                }
                for building_id, monthly_stats in chunk
            ]

            response = session.post(
                f"{SUPABASE_URL}/rest/v1/building_precip_monthly?on_conflict=building_target_id",
                headers=headers,
                json=body,
                timeout=REQUEST_TIMEOUT_SECONDS,
            )

            if response.status_code == 404 and "building_precip_monthly" in response.text:
                raise RuntimeError(
                    "Table building_precip_monthly does not exist. Create it first using this SQL:\n"
                    + OUTPUT_TABLE_DDL.strip()
                )

            response.raise_for_status()


def _ensure_output_table_exists_rest():
    headers = _rest_headers()
    params = {
        "select": "id",
        "limit": "1",
    }
    response = requests.get(f"{SUPABASE_URL}/rest/v1/building_precip_monthly", headers=headers, params=params, timeout=REQUEST_TIMEOUT_SECONDS)

    if response.status_code == 404 and "building_precip_monthly" in response.text:
        raise RuntimeError(
            "Table building_precip_monthly does not exist. Create it first using this SQL:\n"
            + OUTPUT_TABLE_DDL.strip()
        )

    response.raise_for_status()


def _month_labels(start, end):
    labels = []
    year = start.year
    month = start.month

    while (year, month) <= (end.year, end.month):
        labels.append(f"{year:04d}-{month:02d}")
        month += 1
        if month > 12:
            month = 1
            year += 1

    return labels


def _summarize_monthly_precip(time_values, precip_values, month_labels):
    grouped = defaultdict(list)

    for day_str, precip in zip(time_values, precip_values):
        if precip is None:
            continue
        month_key = day_str[:7]
        if month_key in month_labels:
            grouped[month_key].append(float(precip))

    monthly_stats = []
    for month_key in month_labels:
        values = grouped.get(month_key, [])
        if values:
            min_precip = round(min(values), 3)
            avg_precip = round(sum(values) / len(values), 3)
            max_precip = round(max(values), 3)
        else:
            min_precip = None
            avg_precip = None
            max_precip = None

        monthly_stats.append(
            {
                "month": month_key,
                "min": min_precip,
                "avg": avg_precip,
                "max": max_precip,
            }
        )

    return monthly_stats


def _fetch_monthly_precip_for_point(session, latitude, longitude, start, end, month_labels):
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "daily": "precipitation_sum",
        "timezone": "UTC",
    }

    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = session.get(OPEN_METEO_ARCHIVE_URL, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
            response.raise_for_status()
            payload = response.json()

            daily = payload.get("daily", {})
            time_values = daily.get("time", [])
            precip_values = daily.get("precipitation_sum", [])

            if len(time_values) != len(precip_values):
                raise ValueError("Open-Meteo daily arrays have mismatched lengths")

            return _summarize_monthly_precip(time_values, precip_values, month_labels)
        except Exception as e:
            last_error = e
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_BACKOFF_SECONDS * attempt)

    raise RuntimeError(f"Failed weather request for ({latitude}, {longitude}): {last_error}")


def _build_precip_payload(rows, month_labels, end_date):
    weather_cache = {}
    payload_rows = []
    failed_count = 0

    with requests.Session() as session:
        for index, (building_id, latitude, longitude) in enumerate(rows, start=1):
            cache_key = (round(float(latitude), 6), round(float(longitude), 6))

            try:
                if cache_key not in weather_cache:
                    weather_cache[cache_key] = _fetch_monthly_precip_for_point(
                        session,
                        cache_key[0],
                        cache_key[1],
                        START_DATE,
                        end_date,
                        month_labels,
                    )

                payload_rows.append((building_id, weather_cache[cache_key]))

                if index % 100 == 0:
                    print(f"Processed weather for {index}/{len(rows)} rows...")
            except Exception as e:
                failed_count += 1
                print(f"Failed building_target id {building_id}: {e}")

    return payload_rows, failed_count


def build_precip_table(limit=None):
    end_date = date.today()
    if end_date < START_DATE:
        raise RuntimeError("Current date is before April 2025. Update START_DATE or rerun later.")

    month_labels = _month_labels(START_DATE, end_date)
    rows = None
    postgres_mode = True
    conn = None
    cur = None

    try:
        conn = _connect_supabase()
        cur = conn.cursor()

        cur.execute(OUTPUT_TABLE_DDL)
        cur.execute(
            """
            SELECT id, latitude, longitude
            FROM building_targets
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL
            ORDER BY id;
            """
        )
        rows = cur.fetchall()
        if limit is not None:
            rows = rows[:limit]
        print("Using Postgres mode.")
    except Exception as e:
        postgres_mode = False
        if conn is not None:
            conn.close()
            conn = None
        print(f"Postgres mode unavailable: {e}")
        print("Falling back to Supabase REST mode.")
        rows = _fetch_building_rows_rest(limit=limit)
        _ensure_output_table_exists_rest()
    finally:
        if cur:
            cur.close()

    print(f"Processing {len(rows)} building rows from {START_DATE.isoformat()} to {end_date.isoformat()}...")

    payload_rows, failed_count = _build_precip_payload(rows, month_labels, end_date)

    if postgres_mode:
        upsert_sql = """
            INSERT INTO building_precip_monthly (building_target_id, monthly_precip_min_avg_max)
            VALUES (%s, %s::jsonb)
            ON CONFLICT (building_target_id) DO UPDATE
            SET monthly_precip_min_avg_max = EXCLUDED.monthly_precip_min_avg_max;
        """

        assert conn is not None
        cur = conn.cursor()
        for index, (building_id, monthly_stats) in enumerate(payload_rows, start=1):
            cur.execute(upsert_sql, (building_id, json.dumps(monthly_stats)))
            if index % 100 == 0:
                conn.commit()
                print(f"Upserted {index}/{len(payload_rows)} precipitation rows...")

        conn.commit()
        cur.close()
        conn.close()
    else:
        _upsert_results_rest(payload_rows)

    print("Done.")
    print(f"Updated rows: {len(payload_rows)}")
    print(f"Failed rows: {failed_count}")
    print("Table: building_precip_monthly")


def main():
    parser = argparse.ArgumentParser(description="Build monthly precipitation table for building targets")
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Optional limit for number of building rows to process (useful for quick tests)",
    )
    args = parser.parse_args()

    build_precip_table(limit=args.limit)


if __name__ == "__main__":
    main()
