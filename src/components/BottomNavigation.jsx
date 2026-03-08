import { NavLink, useNavigate } from 'react-router-dom';

const BottomNavigation = ({ roomId }) => {
    const navigate = useNavigate();
    const hasActiveGame = !!roomId;

    return (
        <nav className="bottom-nav">
            <NavLink
                to="/rooms"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
                <i className="bi bi-grid-fill"></i>
                <span>Rooms</span>
            </NavLink>

            <button
                className={`nav-item ${window.location.pathname.includes('/game/') ? 'active' : ''}`}
                onClick={() => hasActiveGame && navigate(`/game/${roomId}`)}
                disabled={!hasActiveGame}
                title={!hasActiveGame ? "No active game" : "Go to game"}
            >
                <i className="bi bi-controller"></i>
                <span>Game</span>
            </button>

            <NavLink
                to="/profile"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
                <i className="bi bi-person-fill"></i>
                <span>Profile</span>
            </NavLink>

            <NavLink
                to="/settings"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
                <i className="bi bi-gear-fill"></i>
                <span>Settings</span>
            </NavLink>
        </nav>
    );
};

export default BottomNavigation;
