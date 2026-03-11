from fastapi import APIRouter, Depends, Query, HTTPException
from typing import Optional
from datetime import datetime, timezone

from auth import get_current_user
from models import User
from schemas import (
    SensorReading,
    GasAnalysisResult,
    AlertsResponse,
    DashboardStats,
)
from services.supabase_service import supabase_service
from services.gas_analysis import analyze_reading, generate_alerts, estimate_gases, get_calibrated_reading

router = APIRouter(prefix="/api/sensors", tags=["Sensors"])


@router.get("/latest", response_model=SensorReading)
async def get_latest_reading(current_user: User = Depends(get_current_user)):
    """Fetch the most recent sensor reading from Supabase."""
    try:
        reading = await supabase_service.get_latest()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    if not reading:
        raise HTTPException(status_code=404, detail="No sensor readings available")
    return reading


@router.get("/history")
async def get_history(
    limit: int = Query(default=50, ge=1, le=500),
    current_user: User = Depends(get_current_user),
):
    """Fetch historical sensor readings."""
    try:
        readings = await supabase_service.get_history(limit)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    return readings


@router.get("/analysis", response_model=GasAnalysisResult)
async def get_gas_analysis(current_user: User = Depends(get_current_user)):
    """Get full gas analysis with temperature-calibrated values."""
    try:
        reading = await supabase_service.get_latest()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    if not reading:
        raise HTTPException(status_code=404, detail="No sensor readings available")
    return analyze_reading(reading)


@router.get("/alerts", response_model=AlertsResponse)
async def get_alerts(current_user: User = Depends(get_current_user)):
    """Get current alert status based on latest readings."""
    try:
        reading = await supabase_service.get_latest()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    if not reading:
        return AlertsResponse(active_alerts=[], overall_status="safe")

    calibrated = get_calibrated_reading(reading)
    gases = estimate_gases(calibrated)
    return generate_alerts(gases)


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    """Get dashboard summary statistics."""
    try:
        latest = await supabase_service.get_latest()
        recent = await supabase_service.get_readings_since(hours=24)
        total = await supabase_service.get_count()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

    if not recent:
        return DashboardStats(
            total_readings=total,
            latest_reading=latest,
            avg_temperature=0,
            avg_humidity=0,
            alerts_count=0,
            uptime_hours=0,
            air_quality_index=0,
            air_quality_label="N/A",
        )

    avg_temp = sum(r["temperature"] for r in recent) / len(recent)
    avg_hum = sum(r["humidity"] for r in recent) / len(recent)

    # Compute alerts count from latest reading
    alerts_count = 0
    aqi = 0.0
    aqi_label = "Good"
    if latest:
        analysis = analyze_reading(latest)
        aqi = analysis.air_quality_index
        aqi_label = analysis.air_quality_label
        calibrated = get_calibrated_reading(latest)
        gases = estimate_gases(calibrated)
        alert_resp = generate_alerts(gases)
        alerts_count = len(alert_resp.active_alerts)

    # Estimate uptime from first and last reading
    uptime = 0.0
    if len(recent) >= 2:
        first_ts = recent[-1].get("created_at", "")
        last_ts = recent[0].get("created_at", "")
        try:
            t0 = datetime.fromisoformat(first_ts.replace("Z", "+00:00"))
            t1 = datetime.fromisoformat(last_ts.replace("Z", "+00:00"))
            uptime = round((t1 - t0).total_seconds() / 3600, 1)
        except Exception:
            uptime = 0.0

    return DashboardStats(
        total_readings=total,
        latest_reading=latest,
        avg_temperature=round(avg_temp, 1),
        avg_humidity=round(avg_hum, 1),
        alerts_count=alerts_count,
        uptime_hours=uptime,
        air_quality_index=aqi,
        air_quality_label=aqi_label,
    )
