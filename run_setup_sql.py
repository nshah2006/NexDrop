import psycopg2
import os
from dotenv import load_dotenv

# Load connection string from .env file
load_dotenv()

DB_URL = os.getenv("SUPABASE_DB_URL")

def run_setup_sql():
    if not DB_URL:
        print("Error: Please check your .env file for SUPABASE_DB_URL")
        return

    print("Connecting to Supabase PostgreSQL...")
    try:
        conn = psycopg2.connect(DB_URL)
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
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

if __name__ == "__main__":
    run_setup_sql()
