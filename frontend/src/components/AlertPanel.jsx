export default function AlertPanel({ alerts }) {
    if (!alerts) {
        return (
            <div className="glass-card" id="alert-panel">
                <div className="glass-card-header">
                    <span className="glass-card-title">Active Alerts</span>
                </div>
                <div className="no-alerts">
                    <p>Loading alert status…</p>
                </div>
            </div>
        );
    }

    const overallClass = alerts.overall_status === 'danger' ? 'danger' :
        alerts.overall_status === 'warning' ? 'warning' : 'safe';

    return (
        <div className="glass-card slide-up" id="alert-panel">
            <div className="glass-card-header">
                <span className="glass-card-title">Active Alerts</span>
                <span className={`sensor-badge ${overallClass}`}>
                    {overallClass === 'safe' ? 'Normal' :
                        overallClass === 'warning' ? 'Warning' : 'Critical'}
                </span>
            </div>

            {alerts.active_alerts.length === 0 ? (
                <div className="no-alerts">
                    <p>All sensors within safe limits</p>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        System operating normally
                    </span>
                </div>
            ) : (
                <div className="alerts-list">
                    {alerts.active_alerts.map((alert, i) => (
                        <div className={`alert-item ${alert.severity}`} key={i} id={`alert-${i}`}>
                            <div className="alert-content">
                                <div className="alert-title">
                                    {alert.alert_type.replace(/_/g, ' ').toUpperCase()}
                                </div>
                                <div className="alert-message">{alert.message}</div>
                                <div className="alert-meta">
                                    {alert.sensor} • Value: {alert.value} • Threshold: {alert.threshold}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
