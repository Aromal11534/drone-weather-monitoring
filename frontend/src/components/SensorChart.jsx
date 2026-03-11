import { useState, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const VIEWS = [
    { key: 'all', label: 'All Sensors' },
    { key: 'gas', label: 'Gas Only' },
    { key: 'env', label: 'Environment' },
];

export default function SensorChart({ history }) {
    const [view, setView] = useState('all');

    const chartData = useMemo(() => {
        if (!history || history.length === 0) return null;

        const sorted = [...history].reverse();
        const labels = sorted.map((r) => {
            const d = new Date(r.created_at);
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        });

        const datasets = [];

        if (view === 'all' || view === 'gas') {
            datasets.push(
                {
                    label: 'MQ-2',
                    data: sorted.map((r) => r.mq2),
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249, 115, 22, 0.08)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.4,
                    fill: true,
                },
                {
                    label: 'MQ-135',
                    data: sorted.map((r) => r.mq135),
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.08)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.4,
                    fill: true,
                },
                {
                    label: 'MQ-6',
                    data: sorted.map((r) => r.mq6),
                    borderColor: '#06b6d4',
                    backgroundColor: 'rgba(6, 182, 212, 0.08)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.4,
                    fill: true,
                }
            );
        }

        if (view === 'all' || view === 'env') {
            datasets.push(
                {
                    label: 'Temperature (°C)',
                    data: sorted.map((r) => r.temperature),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.4,
                    fill: true,
                    yAxisID: view === 'env' ? 'y' : 'y1',
                },
                {
                    label: 'Humidity (%)',
                    data: sorted.map((r) => r.humidity),
                    borderColor: '#22d3ee',
                    backgroundColor: 'rgba(34, 211, 238, 0.08)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    tension: 0.4,
                    fill: true,
                    yAxisID: view === 'env' ? 'y' : 'y1',
                }
            );
        }

        return { labels, datasets };
    }, [history, view]);

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                display: true,
                position: 'bottom',
                labels: {
                    color: '#94a3b8',
                    font: { family: "'Inter', sans-serif", size: 11 },
                    padding: 16,
                    usePointStyle: true,
                    pointStyleWidth: 8,
                },
            },
            tooltip: {
                backgroundColor: 'rgba(17, 24, 39, 0.95)',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: 1,
                titleColor: '#f1f5f9',
                bodyColor: '#94a3b8',
                titleFont: { family: "'Inter', sans-serif", weight: 600 },
                bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
                padding: 12,
                cornerRadius: 8,
            },
        },
        scales: {
            x: {
                grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                ticks: {
                    color: '#64748b',
                    font: { family: "'Inter', sans-serif", size: 10 },
                    maxTicksLimit: 12,
                },
            },
            y: {
                position: 'left',
                grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
                ticks: {
                    color: '#64748b',
                    font: { family: "'JetBrains Mono', monospace", size: 10 },
                },
            },
            ...(view === 'all' ? {
                y1: {
                    position: 'right',
                    grid: { display: false },
                    ticks: {
                        color: '#64748b',
                        font: { family: "'JetBrains Mono', monospace", size: 10 },
                    },
                },
            } : {}),
        },
    };

    return (
        <div className="glass-card slide-up" id="sensor-chart">
            <div className="glass-card-header">
                <span className="glass-card-title">Sensor History</span>
                <div className="chart-controls">
                    {VIEWS.map((v) => (
                        <button
                            key={v.key}
                            className={`chart-btn ${view === v.key ? 'active' : ''}`}
                            onClick={() => setView(v.key)}
                        >
                            {v.label}
                        </button>
                    ))}
                </div>
            </div>
            <div className="chart-container">
                {chartData ? (
                    <Line data={chartData} options={options} />
                ) : (
                    <div className="no-alerts">
                        <p>No historical data available</p>
                    </div>
                )}
            </div>
        </div>
    );
}
