export default function SensorCard({ label, sensorId, value, unit, status, description }) {
    const statusClass = status === 'danger' ? 'danger' : status === 'warning' ? 'warning' : 'safe';

    return (
        <div className={`sensor-card ${sensorId} slide-up`} id={`sensor-card-${sensorId}`}>
            <div className="sensor-card-header">
                <span className="sensor-label">{label}</span>
                <span className={`sensor-badge ${statusClass}`}>
                    {statusClass === 'safe' ? 'Normal' : statusClass === 'warning' ? 'Warning' : 'Critical'}
                </span>
            </div>
            <div className={`sensor-value ${sensorId}`}>
                {typeof value === 'number' ? value.toFixed(1) : '--'}
            </div>
            <div className="sensor-unit">{unit}</div>
            <div className="sensor-meta">
                <span className="pulse-dot" style={{
                    background: statusClass === 'safe' ? 'var(--status-safe)' :
                        statusClass === 'warning' ? 'var(--status-warning)' :
                            'var(--status-danger)'
                }}></span>
                <span>{description || 'Live reading'}</span>
            </div>
        </div>
    );
}
