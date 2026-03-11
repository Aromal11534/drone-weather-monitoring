"""
Gas Analysis Service
────────────────────
Processes raw MQ-series sensor readings, applies temperature-based calibration
using the DHT22 data, estimates gas concentrations, detects dominant gases,
and generates risk alerts.

Sensor capabilities:
  • MQ-2  : LPG, propane, hydrogen, methane, smoke
  • MQ-135: NH3, NOx, benzene, CO2, alcohol, smoke
  • MQ-6  : LPG, butane, propane, methane (natural gas)
  • DHT22 : Temperature & humidity (for calibration)
"""

import os
from typing import List, Dict, Any, Optional
from schemas import (
    CalibratedReading,
    GasConcentration,
    GasAnalysisResult,
    AlertInfo,
    AlertsResponse,
)


# ───── Temperature Calibration ─────
# MQ sensors are rated at 20°C / 65% RH. Sensitivity drifts with temperature.
# Coefficients derived from MQ sensor datasheets (approximate linear model).

REFERENCE_TEMP = 20.0   # °C
REFERENCE_RH = 65.0     # %
ADC_MAX = 4095.0
MQ135_BASELINE = float(os.getenv("MQ135_BASELINE", "2000"))

TEMP_COEFFICIENTS = {
    "mq2":   -0.015,   # ~1.5 % sensitivity loss per °C above ref
    "mq135": -0.012,
    "mq6":   -0.018,
}

HUMIDITY_COEFFICIENTS = {
    "mq2":   -0.005,
    "mq135": -0.004,
    "mq6":   -0.006,
}


def calibrate_reading(
    raw_value: float,
    sensor: str,
    temperature: float,
    humidity: float,
) -> float:
    """Apply temperature and humidity correction to a raw analog value."""
    temp_factor = 1.0 + TEMP_COEFFICIENTS.get(sensor, 0) * (temperature - REFERENCE_TEMP)
    rh_factor = 1.0 + HUMIDITY_COEFFICIENTS.get(sensor, 0) * (humidity - REFERENCE_RH)
    correction = temp_factor * rh_factor
    if correction <= 0:
        correction = 0.01
    return round(raw_value / correction, 2)


def get_calibrated_reading(reading: Dict[str, Any]) -> CalibratedReading:
    """Produce a calibrated reading from a raw Supabase row."""
    temp = reading.get("temperature", REFERENCE_TEMP)
    rh = reading.get("humidity", REFERENCE_RH)
    return CalibratedReading(
        mq2_raw=reading["mq2"],
        mq135_raw=reading["mq135"],
        mq6_raw=reading["mq6"],
        mq2_calibrated=calibrate_reading(reading["mq2"], "mq2", temp, rh),
        mq135_calibrated=calibrate_reading(reading["mq135"], "mq135", temp, rh),
        mq6_calibrated=calibrate_reading(reading["mq6"], "mq6", temp, rh),
        temperature=temp,
        humidity=rh,
    )


# ───── Gas Concentration Estimation ─────
# Based on sensor cross-sensitivity curves from datasheets.
# Values are approximate ppm mapped from calibrated analog readings.

def _risk_level(ppm: float, thresholds: tuple) -> str:
    """Classify risk: (safe_max, moderate_max, warning_max)."""
    safe, moderate, warning = thresholds
    if ppm <= safe:
        return "safe"
    elif ppm <= moderate:
        return "moderate"
    elif ppm <= warning:
        return "warning"
    return "danger"


def _normalize_adc(value: float) -> float:
    return max(value, 0) / ADC_MAX * 1000.0


def _ratio(value: float, baseline: float) -> float:
    return value / baseline if baseline > 0 else 0.0


def estimate_gases(calibrated: CalibratedReading) -> List[GasConcentration]:
    """Estimate individual gas concentrations from calibrated sensor values."""
    gases = []

    # ── MQ-2 derived gases ──
    mq2 = _normalize_adc(calibrated.mq2_calibrated)

    gases.append(GasConcentration(
        gas_name="LPG",
        value=round(mq2 * 2.5, 1),
        unit="ppm",
        sensor_source="MQ-2",
        risk_level=_risk_level(mq2 * 2.5, (200, 1000, 5000)),
    ))
    gases.append(GasConcentration(
        gas_name="Smoke",
        value=round(mq2 * 1.8, 1),
        unit="ppm",
        sensor_source="MQ-2",
        risk_level=_risk_level(mq2 * 1.8, (100, 400, 1000)),
    ))
    gases.append(GasConcentration(
        gas_name="Hydrogen",
        value=round(mq2 * 1.2, 1),
        unit="ppm",
        sensor_source="MQ-2",
        risk_level=_risk_level(mq2 * 1.2, (500, 2000, 4000)),
    ))

    # ── MQ-135 derived gases ──
    mq135_ratio = _ratio(calibrated.mq135_calibrated, MQ135_BASELINE)
    mq135_index = mq135_ratio * 100.0

    gases.append(GasConcentration(
        gas_name="CO₂",
        value=round(mq135_index * 1.0, 1),
        unit="index",
        sensor_source="MQ-135",
        risk_level=_risk_level(mq135_index * 1.0, (120, 150, 200)),
    ))
    gases.append(GasConcentration(
        gas_name="NH₃",
        value=round(mq135_index * 0.8, 1),
        unit="index",
        sensor_source="MQ-135",
        risk_level=_risk_level(mq135_index * 0.8, (120, 150, 200)),
    ))
    gases.append(GasConcentration(
        gas_name="Benzene",
        value=round(mq135_index * 0.6, 1),
        unit="index",
        sensor_source="MQ-135",
        risk_level=_risk_level(mq135_index * 0.6, (120, 150, 200)),
    ))
    gases.append(GasConcentration(
        gas_name="NOx",
        value=round(mq135_index * 0.7, 1),
        unit="index",
        sensor_source="MQ-135",
        risk_level=_risk_level(mq135_index * 0.7, (120, 150, 200)),
    ))

    # ── MQ-6 derived gases ──
    mq6 = _normalize_adc(calibrated.mq6_calibrated)

    gases.append(GasConcentration(
        gas_name="Methane",
        value=round(mq6 * 2.8, 1),
        unit="ppm",
        sensor_source="MQ-6",
        risk_level=_risk_level(mq6 * 2.8, (1000, 5000, 25000)),
    ))
    gases.append(GasConcentration(
        gas_name="Butane",
        value=round(mq6 * 2.0, 1),
        unit="ppm",
        sensor_source="MQ-6",
        risk_level=_risk_level(mq6 * 2.0, (200, 1000, 5000)),
    ))
    gases.append(GasConcentration(
        gas_name="Propane",
        value=round(mq6 * 1.6, 1),
        unit="ppm",
        sensor_source="MQ-6",
        risk_level=_risk_level(mq6 * 1.6, (200, 1000, 5000)),
    ))

    return gases


# ───── Air Quality Index (simplified) ─────

def compute_aqi(gases: List[GasConcentration]) -> tuple:
    """Return (aqi_value, label) on a 0-500 scale."""
    # Weight dangerous gases more heavily
    weights = {
        "CO₂": 0.15, "NH₃": 0.15, "Benzene": 0.2, "NOx": 0.15,
        "LPG": 0.1, "Smoke": 0.1, "Methane": 0.05, "Hydrogen": 0.05,
        "Butane": 0.025, "Propane": 0.025,
    }
    risk_scores = {"safe": 0, "moderate": 1, "warning": 2, "danger": 3}

    aqi = 0.0
    for g in gases:
        w = weights.get(g.gas_name, 0.05)
        s = risk_scores.get(g.risk_level, 0)
        aqi += w * s * 166.67  # scale so max ≈ 500

    aqi = min(round(aqi, 1), 500)

    if aqi <= 50:
        label = "Good"
    elif aqi <= 100:
        label = "Moderate"
    elif aqi <= 150:
        label = "Unhealthy for Sensitive Groups"
    elif aqi <= 200:
        label = "Unhealthy"
    elif aqi <= 300:
        label = "Very Unhealthy"
    else:
        label = "Hazardous"

    return aqi, label


# ───── Dominant Gas ─────

def find_dominant_gas(gases: List[GasConcentration]) -> str:
    """Return the gas with the highest relative risk contribution."""
    risk_scores = {"safe": 0, "moderate": 1, "warning": 2, "danger": 3}
    if not gases:
        return "None"
    dominant = max(gases, key=lambda g: (risk_scores.get(g.risk_level, 0), g.value))
    return dominant.gas_name


# ───── Full Analysis ─────

def analyze_reading(reading: Dict[str, Any]) -> GasAnalysisResult:
    """Run complete gas analysis on a single reading."""
    calibrated = get_calibrated_reading(reading)
    gases = estimate_gases(calibrated)
    aqi, label = compute_aqi(gases)
    dominant = find_dominant_gas(gases)

    return GasAnalysisResult(
        calibrated=calibrated,
        gases=gases,
        dominant_gas=dominant,
        air_quality_index=aqi,
        air_quality_label=label,
        timestamp=reading.get("created_at"),
    )


# ───── Alert Generation ─────

ALERT_THRESHOLDS = {
    "LPG":     {"sensor": "MQ-2",  "warning": 1000, "critical": 5000, "type": "lpg_leak"},
    "Smoke":   {"sensor": "MQ-2",  "warning": 400,  "critical": 1000, "type": "smoke_detected"},
    "CO₂":     {"sensor": "MQ-135","warning": 140,  "critical": 180,  "type": "poor_air_quality"},
    "NH₃":     {"sensor": "MQ-135","warning": 140,  "critical": 180,  "type": "ammonia_detected"},
    "Benzene": {"sensor": "MQ-135","warning": 140,  "critical": 180,  "type": "benzene_detected"},
    "Methane": {"sensor": "MQ-6",  "warning": 5000, "critical": 25000,"type": "methane_leak"},
    "Butane":  {"sensor": "MQ-6",  "warning": 1000, "critical": 5000, "type": "butane_leak"},
}


def generate_alerts(gases: List[GasConcentration]) -> AlertsResponse:
    """Check gas concentrations against thresholds and produce alerts."""
    alerts: List[AlertInfo] = []

    for gas in gases:
        thresholds = ALERT_THRESHOLDS.get(gas.gas_name)
        if not thresholds:
            continue

        if gas.value >= thresholds["critical"]:
            alerts.append(AlertInfo(
                alert_type=thresholds["type"],
                severity="critical",
                message=f"CRITICAL: {gas.gas_name} at {gas.value} {gas.unit} — exceeds safe limit!",
                sensor=thresholds["sensor"],
                value=gas.value,
                threshold=thresholds["critical"],
            ))
        elif gas.value >= thresholds["warning"]:
            alerts.append(AlertInfo(
                alert_type=thresholds["type"],
                severity="warning",
                message=f"WARNING: {gas.gas_name} elevated at {gas.value} {gas.unit}",
                sensor=thresholds["sensor"],
                value=gas.value,
                threshold=thresholds["warning"],
            ))

    overall = "safe"
    if any(a.severity == "critical" for a in alerts):
        overall = "danger"
    elif any(a.severity == "warning" for a in alerts):
        overall = "warning"

    return AlertsResponse(active_alerts=alerts, overall_status=overall)
