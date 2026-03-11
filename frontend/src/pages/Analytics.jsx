import { useState, useEffect, useCallback } from 'react';
import { MdTimeline, MdInsights, MdThermostat, MdWaterDrop } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';
import SensorChart from '../components/SensorChart';

const REFRESH_INTERVAL = 5000;

export default function Analytics() {
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = useCallback(async () => {
        const [historyRes, statsRes] = await Promise.allSettled([
            sensorAPI.getHistory(200),
            sensorAPI.getStats(),
        ]);

        if (historyRes.status === 'fulfilled') setHistory(historyRes.value.data);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);

        const failures = [historyRes, statsRes].filter((res) => res.status === 'rejected');
        if (failures.length > 0) {
            setError(getErrorMessage(failures[0].reason, 'Unable to fetch analytics data'));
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

    const summarize = (rows, key) => {
        if (!rows.length) return { min: '--', max: '--', avg: '--' };
        const values = rows.map((r) => r[key]).filter((v) => typeof v === 'number');
        if (!values.length) return { min: '--', max: '--', avg: '--' };
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        return { min: min.toFixed(1), max: max.toFixed(1), avg: avg.toFixed(1) };
    };

    const mq2 = summarize(history, 'mq2');
    const mq135 = summarize(history, 'mq135');
    const mq6 = summarize(history, 'mq6');
    const temp = summarize(history, 'temperature');
    const hum = summarize(history, 'humidity');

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
                            <h2>Analytics</h2>
                            <p>Trends, baselines, and multi-sensor insights</p>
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
                            <MdTimeline />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.total_readings?.toLocaleString() || '0'}</div>
                            <div className="stat-label">Total Readings</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdInsights />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.air_quality_index?.toFixed(0) || '0'}</div>
                            <div className="stat-label">AQI Index</div>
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
                        <div className="stat-icon cyan" aria-hidden="true">
                            <MdWaterDrop />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.avg_humidity?.toFixed(1) || '--'}%</div>
                            <div className="stat-label">Avg Humidity</div>
                        </div>
                    </div>
                </div>

                <div className="page-grid">
                    <div className="full-width">
                        <SensorChart history={history} />
                    </div>
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Range Summary</span>
                        </div>
                        <div className="metric-list">
                            <div className="metric-row">
                                <span className="label">MQ-2</span>
                                <span className="value">{mq2.min} / {mq2.avg} / {mq2.max}</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">MQ-135</span>
                                <span className="value">{mq135.min} / {mq135.avg} / {mq135.max}</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">MQ-6</span>
                                <span className="value">{mq6.min} / {mq6.avg} / {mq6.max}</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Temperature</span>
                                <span className="value">{temp.min} / {temp.avg} / {temp.max} °C</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Humidity</span>
                                <span className="value">{hum.min} / {hum.avg} / {hum.max} %</span>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Operational Summary</span>
                        </div>
                        <div className="metric-list">
                            <div className="metric-row">
                                <span className="label">Uptime (24h)</span>
                                <span className="value">{stats?.uptime_hours?.toFixed(1) || '0.0'} hrs</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Active Alerts</span>
                                <span className="value">{stats?.alerts_count || 0}</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">AQI Label</span>
                                <span className="value">{stats?.air_quality_label || 'N/A'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
