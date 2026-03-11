import httpx
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta, timezone

from config import settings


class SupabaseService:
    """Service to interact with Supabase REST API for sensor readings."""

    def __init__(self):
        self.base_url = f"{settings.supabase_url}/rest/v1"
        self.table = settings.supabase_table
        key = settings.supabase_service_key or settings.supabase_key
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def _format_error(self, response: httpx.Response) -> str:
        detail = None
        try:
            data = response.json()
            if isinstance(data, dict):
                detail = data.get("message") or data.get("error") or data.get("hint")
        except Exception:
            detail = None

        if response.status_code == 404:
            base = detail or "Resource not found"
            return (
                "Supabase error: "
                f"{base}. Verify project URL, table name '{self.table}', and RLS policies."
            )
        if response.status_code in {401, 403}:
            base = detail or "Unauthorized"
            return (
                "Supabase error: "
                f"{base}. Check SUPABASE_KEY or SUPABASE_SERVICE_KEY."
            )

        base = detail or response.text or response.reason_phrase
        return f"Supabase error: {base}"

    async def get_latest(self) -> Optional[Dict[str, Any]]:
        """Fetch the most recent sensor reading."""
        url = f"{self.base_url}/{self.table}"
        params = {
            "order": "created_at.desc",
            "limit": "1",
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=self.headers, params=params)
            if response.is_error:
                raise RuntimeError(self._format_error(response))
            data = response.json()
            return data[0] if data else None

    async def get_history(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Fetch historical sensor readings."""
        url = f"{self.base_url}/{self.table}"
        params = {
            "order": "created_at.desc",
            "limit": str(limit),
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=self.headers, params=params)
            if response.is_error:
                raise RuntimeError(self._format_error(response))
            return response.json()

    async def get_readings_since(self, hours: int = 24) -> List[Dict[str, Any]]:
        """Fetch readings from the last N hours."""
        since = (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()
        url = f"{self.base_url}/{self.table}"
        params = {
            "created_at": f"gte.{since}",
            "order": "created_at.desc",
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=self.headers, params=params)
            if response.is_error:
                raise RuntimeError(self._format_error(response))
            return response.json()

    async def get_count(self) -> int:
        """Get total number of readings."""
        url = f"{self.base_url}/{self.table}"
        headers = {**self.headers, "Prefer": "count=exact"}
        params = {"select": "id", "limit": "0"}
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, params=params)
            if response.is_error:
                raise RuntimeError(self._format_error(response))
            content_range = response.headers.get("content-range", "*/0")
            total = content_range.split("/")[-1]
            return int(total) if total != "*" else 0


supabase_service = SupabaseService()
