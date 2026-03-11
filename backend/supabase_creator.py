import os
import re
import sys
import socket
from urllib.parse import urlparse

from sqlalchemy import create_engine, text
from sqlalchemy.exc import NoSuchModuleError, OperationalError
from dotenv import load_dotenv


def normalize_table_name(name: str) -> str:
    if not name:
        return ""
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
        return ""
    return name


def build_ddl(table: str) -> str:
    return f"""
    CREATE TABLE IF NOT EXISTS public."{table}" (
        id bigserial PRIMARY KEY,
        mq2 double precision NOT NULL,
        mq135 double precision NOT NULL,
        mq6 double precision NOT NULL,
        temperature double precision NOT NULL,
        humidity double precision NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS "{table}_created_at_idx"
        ON public."{table}" (created_at DESC);
    """


def main() -> int:
    load_dotenv()
    table = normalize_table_name(os.getenv("SUPABASE_TABLE", "sensor_readings"))
    if not table:
        print("Invalid SUPABASE_TABLE. Use letters, numbers, and underscore only.")
        return 1

    db_url = os.getenv("SUPABASE_DB_URL")
    if not db_url:
        print("SUPABASE_DB_URL is not set.")
        print("Set it to the Supabase database connection string and rerun.")
        print(build_ddl(table).strip())
        return 1

    parsed = urlparse(db_url)
    host = parsed.hostname
    if not host:
        print("Invalid SUPABASE_DB_URL. Host is missing.")
        return 1

    try:
        addr_info = socket.getaddrinfo(host, parsed.port or 5432)
        resolved = sorted({info[4][0] for info in addr_info})
        if resolved:
            print(f"Resolved database host: {host} -> {', '.join(resolved)}")
        if all(":" in addr for addr in resolved):
            print("Host resolves to IPv6 only. Ensure IPv6 connectivity.")
    except socket.gaierror:
        print(f"Unable to resolve database host: {host}")
        print("Verify the project reference in SUPABASE_DB_URL.")
        print("Example host format: db.<project-ref>.supabase.co")
        return 1

    if "sslmode=" not in db_url:
        db_url = f"{db_url}{'&' if '?' in db_url else '?'}sslmode=require"

    try:
        engine = create_engine(db_url)
    except NoSuchModuleError as exc:
        print(f"Database driver missing: {exc}")
        print("Install a PostgreSQL driver, e.g. pip install psycopg2-binary")
        return 1

    ddl = build_ddl(table)
    try:
        with engine.begin() as connection:
            for statement in ddl.split(";"):
                stmt = statement.strip()
                if stmt:
                    connection.execute(text(stmt))
    except OperationalError as exc:
        host = urlparse(db_url).hostname or "unknown"
        message = str(exc.orig) if hasattr(exc, "orig") else str(exc)
        if "could not translate host name" in message or "Name or service not known" in message:
            print(f"Unable to resolve database host: {host}")
            print("Verify the project reference in SUPABASE_DB_URL.")
            print("Example host format: db.<project-ref>.supabase.co")
        else:
            print(f"Database connection failed: {message}")
        return 1

    print(f"Schema ready: public.{table}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
