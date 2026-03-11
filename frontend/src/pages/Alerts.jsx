import { useState, useEffect, useCallback } from 'react';
import { MdNotifications, MdWarning, MdUpdate, MdShield } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';
import AlertPanel from '../components/AlertPanel';

const REFRESH_INTERVAL = 5000;

export default function Alerts() {
    const [alerts, setAlerts] = useState(null);
    const [latest, setLatest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = useCallback(async () => {
        const [alertsRes, latestRes] = await Promise.allSettled([
            sensorAPI.getAlerts(),
            sensorAPI.getLatest(),
        ]);

        if (alertsRes.status === 'fulfilled') setAlerts(alertsRes.value.data);
        if (latestRes.status === 'fulfilled') setLatest(latestRes.value.data);

        const failures = [alertsRes, latestRes].filter((res) => res.status === 'rejected');
        if (failures.length > 0) {
            setError(getErrorMessage(failures[0].reason, 'Unable to fetch alert status'));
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

    const overallStatus = alerts?.overall_status || 'safe';
    const activeCount = alerts?.active_alerts?.length || 0;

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
                            <h2>Alerts</h2>
                            <p>Active alerts, escalation signals, and response status</p>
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
                        <div className="stat-icon rose" aria-hidden="true">
                            <MdNotifications />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{activeCount}</div>
                            <div className="stat-label">Active Alerts</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdWarning />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{overallStatus.toUpperCase()}</div>
                            <div className="stat-label">Overall Status</div>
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
                        <div className="stat-icon indigo" aria-hidden="true">
                            <MdShield />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{overallStatus === 'safe' ? 'Normal' : 'Attention'}</div>
                            <div className="stat-label">Response</div>
                        </div>
                    </div>
                </div>

                <div className="page-grid">
                    <AlertPanel alerts={alerts} />
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Active Alert Details</span>
                        </div>
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>Severity</th>
                                        <th>Sensor</th>
                                        <th>Value</th>
                                        <th>Threshold</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeCount === 0 ? (
                                        <tr>
                                            <td colSpan={5}>No active alerts</td>
                                        </tr>
                                    ) : (
                                        alerts.active_alerts.map((alert, index) => (
                                            <tr key={`${alert.alert_type}-${index}`}>
                                                <td>{alert.alert_type.replace(/_/g, ' ')}</td>
                                                <td>
                                                    <span className={`status-chip ${alert.severity === 'critical' ? 'danger' : 'warning'}`}>
                                                        {alert.severity}
                                                    </span>
                                                </td>
                                                <td>{alert.sensor}</td>
                                                <td>{alert.value}</td>
                                                <td>{alert.threshold}</td>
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
