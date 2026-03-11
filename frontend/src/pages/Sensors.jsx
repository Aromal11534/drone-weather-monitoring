import { useState, useEffect, useCallback } from 'react';
import { MdSensors, MdUpdate, MdThermostat, MdWaterDrop } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';
import SensorCard from '../components/SensorCard';

const REFRESH_INTERVAL = 5000;

export default function Sensors() {
    const [latest, setLatest] = useState(null);
    const [history, setHistory] = useState([]);
    const [analysis, setAnalysis] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = useCallback(async () => {
        const [latestRes, historyRes, analysisRes, statsRes] = await Promise.allSettled([
            sensorAPI.getLatest(),
            sensorAPI.getHistory(20),
            sensorAPI.getAnalysis(),
            sensorAPI.getStats(),
        ]);

        if (latestRes.status === 'fulfilled') setLatest(latestRes.value.data);
        if (historyRes.status === 'fulfilled') setHistory(historyRes.value.data);
        if (analysisRes.status === 'fulfilled') setAnalysis(analysisRes.value.data);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);

        const failures = [latestRes, historyRes, analysisRes, statsRes].filter(
            (res) => res.status === 'rejected'
        );
        if (failures.length > 0) {
            setError(getErrorMessage(failures[0].reason, 'Unable to fetch sensor data'));
        } else {
            setError('');
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
        const intervalId = setInterval(fetchData, REFRESH_INTERVAL);
        return () => clearInterval(intervalId);
    }, [fetchData]);

    const getSensorStatus = (sensorName) => {
        if (!analysis || !analysis.gases) return 'safe';
        const gasesForSensor = analysis.gases.filter(
            (g) => g.sensor_source === sensorName
        );
        if (gasesForSensor.some((g) => g.risk_level === 'danger')) return 'danger';
        if (gasesForSensor.some((g) => g.risk_level === 'warning')) return 'warning';
        return 'safe';
    };

    const formatTimestamp = (value) => {
        if (!value) return '—';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '—';
        return date.toLocaleString();
    };

    if (loading) {
        return (
            <div className="app-layout">
                <Sidebar />
                <main className="main-content">
                    <div className="loading-container" style={{ minHeight: '80vh' }}>
                        <div className="spinner"></div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content">
                <div className="page-header">
                    <div className="page-header-row">
                        <div>
                            <h2>Sensors</h2>
                            <p>Live sensor telemetry and operational status</p>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="auth-error" style={{ marginBottom: '16px' }}>
                        {error}
                    </div>
                )}

                <div className="stats-row">
                    <div className="stat-card">
                        <div className="stat-icon indigo" aria-hidden="true">
                            <MdSensors />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.total_readings?.toLocaleString() || '0'}</div>
                            <div className="stat-label">Total Readings</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon cyan" aria-hidden="true">
                            <MdUpdate />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{formatTimestamp(latest?.created_at)}</div>
                            <div className="stat-label">Last Update</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon emerald" aria-hidden="true">
                            <MdThermostat />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.avg_temperature?.toFixed(1) || '--'}°C</div>
                            <div className="stat-label">Avg Temperature</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdWaterDrop />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.avg_humidity?.toFixed(1) || '--'}%</div>
                            <div className="stat-label">Avg Humidity</div>
                        </div>
                    </div>
                </div>

                <div className="sensor-cards-grid">
                    <SensorCard
                        label="MQ-2"
                        sensorId="mq2"
                        value={latest?.mq2}
                        unit="Analog Value • LPG / Smoke / H₂"
                        status={getSensorStatus('MQ-2')}
                        description="Combustible gas detection"
                    />
                    <SensorCard
                        label="MQ-135"
                        sensorId="mq135"
                        value={latest?.mq135}
                        unit="Analog Value • CO₂ / NH₃ / Benzene"
                        status={getSensorStatus('MQ-135')}
                        description="Air quality monitoring"
                    />
                    <SensorCard
                        label="MQ-6"
                        sensorId="mq6"
                        value={latest?.mq6}
                        unit="Analog Value • LPG / Methane / Butane"
                        status={getSensorStatus('MQ-6')}
                        description="Natural gas detection"
                    />
                    <SensorCard
                        label="DHT22"
                        sensorId="dht22"
                        value={latest?.temperature}
                        unit={`°C • Humidity: ${latest?.humidity?.toFixed(1) || '--'}%`}
                        status="safe"
                        description="Temperature calibration sensor"
                    />
                </div>

                <div className="page-grid">
                    <div className="glass-card full-width">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Recent Readings</span>
                        </div>
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Timestamp</th>
                                        <th>MQ-2</th>
                                        <th>MQ-135</th>
                                        <th>MQ-6</th>
                                        <th>Temp (°C)</th>
                                        <th>Humidity (%)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.length === 0 ? (
                                        <tr>
                                            <td colSpan={6}>No readings available</td>
                                        </tr>
                                    ) : (
                                        history.map((row) => (
                                            <tr key={row.id || row.created_at}>
                                                <td>{formatTimestamp(row.created_at)}</td>
                                                <td>{row.mq2?.toFixed(1)}</td>
                                                <td>{row.mq135?.toFixed(1)}</td>
                                                <td>{row.mq6?.toFixed(1)}</td>
                                                <td>{row.temperature?.toFixed(1)}</td>
                                                <td>{row.humidity?.toFixed(1)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
