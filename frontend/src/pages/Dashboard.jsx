import { useState, useEffect, useCallback } from 'react';
import { MdShowChart, MdThermostat, MdWaterDrop, MdAir, MdNotifications } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';
import SensorCard from '../components/SensorCard';
import GasAnalysis from '../components/GasAnalysis';
import AlertPanel from '../components/AlertPanel';
import SensorChart from '../components/SensorChart';

const REFRESH_INTERVAL = 5000;

export default function Dashboard() {
    const [latest, setLatest] = useState(null);
    const [history, setHistory] = useState([]);
    const [analysis, setAnalysis] = useState(null);
    const [alerts, setAlerts] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchData = useCallback(async () => {
        const [latestRes, historyRes, analysisRes, alertsRes, statsRes] =
            await Promise.allSettled([
                sensorAPI.getLatest(),
                sensorAPI.getHistory(100),
                sensorAPI.getAnalysis(),
                sensorAPI.getAlerts(),
                sensorAPI.getStats(),
            ]);

        if (latestRes.status === 'fulfilled') setLatest(latestRes.value.data);
        if (historyRes.status === 'fulfilled') setHistory(historyRes.value.data);
        if (analysisRes.status === 'fulfilled') setAnalysis(analysisRes.value.data);
        if (alertsRes.status === 'fulfilled') setAlerts(alertsRes.value.data);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);

        const failures = [latestRes, historyRes, analysisRes, alertsRes, statsRes].filter(
            (res) => res.status === 'rejected'
        );
        if (failures.length > 0) {
            setError(getErrorMessage(failures[0].reason, 'Unable to fetch sensor data'));
        } else {
            setError('');
        }

        if (failures.length < 5) {
            setLastUpdated(new Date());
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
        const intervalId = setInterval(fetchData, REFRESH_INTERVAL);
        return () => clearInterval(intervalId);
    }, [fetchData]);

    // Determine sensor status from analysis
    const getSensorStatus = (sensorName) => {
        if (!analysis || !analysis.gases) return 'safe';
        const gasesForSensor = analysis.gases.filter(
            (g) => g.sensor_source === sensorName
        );
        if (gasesForSensor.some((g) => g.risk_level === 'danger')) return 'danger';
        if (gasesForSensor.some((g) => g.risk_level === 'warning')) return 'warning';
        return 'safe';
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
                {/* Page Header */}
                <div className="page-header">
                    <div className="page-header-row">
                        <div>
                            <h2>Dashboard</h2>
                            <p>Real-time atmospheric monitoring & gas analysis</p>
                        </div>
                        <div className="status-indicator" id="system-status">
                            <span className={`status-dot ${latest ? 'online' : 'offline'}`}></span>
                            <span>
                                {latest ? 'Live' : 'Offline'}
                                {lastUpdated && (
                                    <> • {lastUpdated.toLocaleTimeString()}</>
                                )}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="auth-error" style={{ marginBottom: '16px' }}>
                        {error} — Ensure Supabase credentials are configured and ESP32 is sending data.
                    </div>
                )}

                {/* Stats Row */}
                <div className="stats-row">
                    <div className="stat-card" id="stat-readings">
                        <div className="stat-icon indigo" aria-hidden="true">
                            <MdShowChart />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.total_readings?.toLocaleString() || '0'}</div>
                            <div className="stat-label">Total Readings</div>
                        </div>
                    </div>
                    <div className="stat-card" id="stat-temperature">
                        <div className="stat-icon emerald" aria-hidden="true">
                            <MdThermostat />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.avg_temperature?.toFixed(1) || '--'}°C</div>
                            <div className="stat-label">Avg Temperature</div>
                        </div>
                    </div>
                    <div className="stat-card" id="stat-humidity">
                        <div className="stat-icon cyan" aria-hidden="true">
                            <MdWaterDrop />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.avg_humidity?.toFixed(1) || '--'}%</div>
                            <div className="stat-label">Avg Humidity</div>
                        </div>
                    </div>
                    <div className="stat-card" id="stat-aqi">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdAir />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.air_quality_index?.toFixed(0) || '0'}</div>
                            <div className="stat-label">Air Quality Index</div>
                        </div>
                    </div>
                    <div className="stat-card" id="stat-alerts">
                        <div className="stat-icon rose" aria-hidden="true">
                            <MdNotifications />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.alerts_count || '0'}</div>
                            <div className="stat-label">Active Alerts</div>
                        </div>
                    </div>
                </div>

                {/* Sensor Cards */}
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

                {/* Dashboard Grid */}
                <div className="dashboard-grid">
                    <div className="full-width">
                        <SensorChart history={history} />
                    </div>
                    <GasAnalysis analysis={analysis} />
                    <AlertPanel alerts={alerts} />
                </div>
            </main>
        </div>
    );
}
