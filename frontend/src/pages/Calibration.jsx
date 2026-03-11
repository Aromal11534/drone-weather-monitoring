import { useState, useEffect, useCallback } from 'react';
import { MdTune, MdThermostat, MdWaterDrop, MdSettings } from 'react-icons/md';
import { sensorAPI, getErrorMessage } from '../api/api';
import Sidebar from '../components/Sidebar';

const REFRESH_INTERVAL = 5000;

export default function Calibration() {
    const [latest, setLatest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = useCallback(async () => {
        const latestRes = await sensorAPI.getLatest().then(
            (res) => ({ status: 'fulfilled', value: res }),
            (reason) => ({ status: 'rejected', reason })
        );

        if (latestRes.status === 'fulfilled') setLatest(latestRes.value.data);
        if (latestRes.status === 'rejected') {
            setError(getErrorMessage(latestRes.reason, 'Unable to fetch calibration data'));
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
                            <h2>Calibration</h2>
                            <p>Reference baselines and sensor calibration guidance</p>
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
                            <MdTune />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{latest?.mq135?.toFixed(1) || '--'}</div>
                            <div className="stat-label">MQ-135 Baseline</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon emerald" aria-hidden="true">
                            <MdThermostat />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{latest?.temperature?.toFixed(1) || '--'}°C</div>
                            <div className="stat-label">Current Temperature</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon cyan" aria-hidden="true">
                            <MdWaterDrop />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">{latest?.humidity?.toFixed(1) || '--'}%</div>
                            <div className="stat-label">Current Humidity</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon amber" aria-hidden="true">
                            <MdSettings />
                        </div>
                        <div className="stat-content">
                            <div className="stat-value">Nominal</div>
                            <div className="stat-label">Calibration Mode</div>
                        </div>
                    </div>
                </div>

                <div className="page-grid">
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Reference Targets</span>
                        </div>
                        <div className="metric-list">
                            <div className="metric-row">
                                <span className="label">Reference Temp</span>
                                <span className="value">20°C</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Reference Humidity</span>
                                <span className="value">65%</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">Baseline Window</span>
                                <span className="value">Clean air, 15-20 min</span>
                            </div>
                            <div className="metric-row">
                                <span className="label">MQ135 Baseline</span>
                                <span className="value">Set via MQ135_BASELINE</span>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title">Calibration Checklist</span>
                        </div>
                        <ul className="list-unstyled">
                            <li>Warm up MQ sensors for at least 24 hours before baseline.</li>
                            <li>Record baseline in clean air with stable temperature.</li>
                            <li>Update MQ135_BASELINE and restart backend.</li>
                            <li>Verify alert thresholds during a controlled test.</li>
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
}
