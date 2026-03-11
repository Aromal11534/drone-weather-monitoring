export default function GasAnalysis({ analysis }) {
    if (!analysis) {
        return (
            <div className="glass-card" id="gas-analysis-panel">
                <div className="glass-card-header">
                    <span className="glass-card-title">Gas Composition Analysis</span>
                </div>
                <div className="no-alerts">
                    <p>Waiting for sensor data…</p>
                </div>
            </div>
        );
    }

    const aqiClass = analysis.air_quality_index <= 50 ? 'good' :
        analysis.air_quality_index <= 150 ? 'moderate' : 'unhealthy';

    return (
        <div className="glass-card slide-up" id="gas-analysis-panel">
            <div className="glass-card-header">
                <span className="glass-card-title">Gas Composition Analysis</span>
                <span className={`aqi-badge ${aqiClass}`}>
                    AQI: {analysis.air_quality_index} — {analysis.air_quality_label}
                </span>
            </div>

            {/* Dominant Gas */}
            <div className="dominant-gas-banner">
                <div>
                    <div className="label">Dominant Gas</div>
                    <div className="value">{analysis.dominant_gas}</div>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                    <div className="label">Temperature Calibration</div>
                    <div className="value" style={{ fontSize: '0.85rem' }}>
                        {analysis.calibrated.temperature}°C / {analysis.calibrated.humidity}% RH
                    </div>
                </div>
            </div>

            {/* Gas Grid */}
            <div className="gas-grid">
                {analysis.gases.map((gas, i) => (
                    <div className="gas-item" key={i}>
                        <div>
                            <div className="gas-name">{gas.gas_name}</div>
                            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{gas.sensor_source}</div>
                        </div>
                        <div className={`gas-value ${gas.risk_level}`}>
                            {gas.value} <span style={{ fontSize: '0.65rem', fontWeight: 400 }}>{gas.unit}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
