import { useState, useEffect, useCallback } from 'react';
import { MdRouter, MdPower, MdSchedule, MdDataset } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';

const REFRESH_INTERVAL = 5000;

export default function DeviceStatus() {
    const [latest, setLatest] = useState(null);
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [online, setOnline] = useState(false);
    const [error, setError] = useState('');

    const fetchData = useCallback(async () => {
        const [latestRes, historyRes, statsRes] = await Promise.allSettled([
            sensorAPI.getLatest(),
            sensorAPI.getHistory(10),
            sensorAPI.getStats(),
        ]);

        if (latestRes.status === 'fulfilled') setLatest(latestRes.value.data);
        if (historyRes.status === 'fulfilled') setHistory(historyRes.value.data);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);

        const failures = [latestRes, historyRes, statsRes].filter((res) => res.status === 'rejected');
        if (failures.length > 0) {
            setError(getErrorMessage(failures[0].reason, 'Unable to fetch device status'));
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

    const formatTimestamp = (value) => {
        if (!value) return '—';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '—';
        return date.toLocaleString();
    };

    useEffect(() => {
        if (!latest?.created_at) {
            setOnline(false);
            return;
        }
        const lastSeen = new Date(latest.created_at);
        if (Number.isNaN(lastSeen.getTime())) {
            setOnline(false);
            return;
        }
        setOnline(Date.now() - lastSeen.getTime() < 2 * 60 * 1000);
    }, [latest?.created_at]);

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
                            <h2>Device Status</h2>
                            <p>Connectivity, uptime, and streaming diagnostics</p>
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
                            <MdRouter />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{online ? 'Online' : 'Offline'}</div>
                            <div className="stat-label">Connection</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon emerald" aria-hidden="true">
                            <MdPower />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.uptime_hours?.toFixed(1) || '0.0'} hrs</div>
                            <div className="stat-label">Uptime (24h)</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon cyan" aria-hidden="true">
                            <MdDataset />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{stats?.total_readings?.toLocaleString() || '0'}</div>
                            <div className="stat-label">Total Readings</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdSchedule />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{formatTimestamp(latest?.created_at)}</div>
                            <div className="stat-label">Last Seen</div>
                        </div>
                    </div>
                </div>

                <div className="page-grid">
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Recent Datasets</span>
                        </div>
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Timestamp</th>
                                        <th>Temp</th>
                                        <th>Humidity</th>
                                        <th>MQ-2</th>
                                        <th>MQ-135</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.length === 0 ? (
                                        <tr>
                                            <td colSpan={5}>No recent data</td>
                                        </tr>
                                    ) : (
                                        history.map((row) => (
                                            <tr key={row.id || row.created_at}>
                                                <td>{formatTimestamp(row.created_at)}</td>
                                                <td>{row.temperature?.toFixed(1)}°C</td>
                                                <td>{row.humidity?.toFixed(1)}%</td>
                                                <td>{row.mq2?.toFixed(1)}</td>
                                                <td>{row.mq135?.toFixed(1)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">System Profile</span>
                        </div>
                        <div className="metric-list">
                            <div className="metric-row">
                                <span className="label">Sampling Interval</span>
                                <span className="value">5 seconds</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">ADC Resolution</span>
                                <span className="value">12-bit (0-4095)</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Telemetry Window</span>
                                <span className="value">Last 10 readings</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Backend Status</span>
                                <span className="value">{online ? 'Receiving data' : 'Awaiting data'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
