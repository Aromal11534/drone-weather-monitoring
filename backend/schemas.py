from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ───── Auth Schemas ─────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=100)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str]
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ───── Sensor Schemas ─────

class SensorReading(BaseModel):
    id: Optional[int] = None
    mq2: float
    mq135: float
    mq6: float
    temperature: float
    humidity: float
    created_at: Optional[datetime] = None


class CalibratedReading(BaseModel):
    mq2_raw: float
    mq135_raw: float
    mq6_raw: float
    mq2_calibrated: float
    mq135_calibrated: float
    mq6_calibrated: float
    temperature: float
    humidity: float


class GasConcentration(BaseModel):
    gas_name: str
    value: float
    unit: str
    sensor_source: str
    risk_level: str  # "safe", "moderate", "warning", "danger"


class GasAnalysisResult(BaseModel):
    calibrated: CalibratedReading
    gases: List[GasConcentration]
    dominant_gas: str
    air_quality_index: float  # 0-500 scale
    air_quality_label: str  # "Good", "Moderate", "Unhealthy", etc.
    timestamp: Optional[datetime] = None


class AlertInfo(BaseModel):
    alert_type: str  # "lpg_leak", "co_poisoning", "poor_air_quality", "methane_leak"
    severity: str    # "info", "warning", "critical"
    message: str
    sensor: str
    value: float
    threshold: float
    timestamp: Optional[datetime] = None


class AlertsResponse(BaseModel):
    active_alerts: List[AlertInfo]
    overall_status: str  # "safe", "warning", "danger"


class DashboardStats(BaseModel):
    total_readings: int
    latest_reading: Optional[SensorReading]
    avg_temperature: float
    avg_humidity: float
    alerts_count: int
    uptime_hours: float
    air_quality_index: float
    air_quality_label: str
