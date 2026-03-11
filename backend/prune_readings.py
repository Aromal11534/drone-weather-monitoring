import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, text


def main() -> int:
    load_dotenv()
    db_url = os.getenv("SUPABASE_DB_URL")
    table = os.getenv("SUPABASE_TABLE", "sensor_readings")
    if not db_url:
        print("SUPABASE_DB_URL is not set.")
        return 1

    engine = create_engine(db_url)
    sql = text(f"""
        DELETE FROM public."{table}"
        WHERE created_at < now() - interval '30 minutes'
    """)
    with engine.begin() as connection:
        result = connection.execute(sql)
        print(f"Deleted rows: {result.rowcount}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
