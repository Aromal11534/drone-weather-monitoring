import { useAuth } from '../context/AuthContext';
import { NavLink, useNavigate } from 'react-router-dom';

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const initials = user?.full_name
        ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
        : user?.username?.substring(0, 2).toUpperCase() || 'U';

    return (
        <aside className="sidebar">
            {/* Brand */}
            <div className="sidebar-brand">
                <h1>AeroSense</h1>
                <p>Monitoring System</p>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                <div className="sidebar-section-label">Main</div>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/dashboard" end id="nav-dashboard">
                    Dashboard
                </NavLink>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/sensors" id="nav-sensors">
                    Sensors
                </NavLink>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/analytics" id="nav-analytics">
                    Analytics
                </NavLink>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/alerts" id="nav-alerts">
                    Alerts
                </NavLink>

                <div className="sidebar-section-label">System</div>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/calibration" id="nav-calibration">
                    Calibration
                </NavLink>
                <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/device-status" id="nav-device">
                    Device Status
                </NavLink>

                <div style={{ flex: 1 }}></div>

                <button className="nav-item" onClick={handleLogout} id="nav-logout">
                    Sign Out
                </button>
            </nav>

            {/* User Info */}
            <div className="sidebar-user">
                <div className="user-avatar">{initials}</div>
                <div className="user-info">
                    <div className="user-name">{user?.full_name || user?.username}</div>
                    <div className="user-email">{user?.email}</div>
                </div>
            </div>
        </aside>
    );
}
