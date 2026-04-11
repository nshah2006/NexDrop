import psycopg2
import os
from urllib.parse import quote, urlparse
from dotenv import load_dotenv

# Load connection string from .env file
load_dotenv()

DB_URL = os.getenv("SUPABASE_DB_URL")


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

def run_setup_sql():
    if not DB_URL:
        print("Error: Please check your .env file for SUPABASE_DB_URL")
        return

    conn = None
    cur = None
    print("Connecting to Supabase PostgreSQL...")
    try:
        conn = _connect_supabase()
        cur = conn.cursor()

        # Read the SQL file
        with open("supabase_setup.sql", "r") as file:
            sql_statements = file.read()

        # Execute the SQL statements
        print("Executing setup script (enabling PostGIS, creating tables, and setting up RLS)...")
        cur.execute(sql_statements)
        
        # Commit the transaction
        conn.commit()
        print("Success! Database schema has been configured on Supabase.")

    except Exception as e:
        print(f"Error during execution: {e}")
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()

if __name__ == "__main__":
    run_setup_sql()
