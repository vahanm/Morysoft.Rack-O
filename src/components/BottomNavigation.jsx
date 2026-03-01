import React from 'react';

const BottomNavigation = ({ view, setView, hasActiveGame }) => {
    return (
        <nav className="bottom-nav">
            <button
                className={`nav-item ${view === 'rooms' ? 'active' : ''}`}
                onClick={() => setView('rooms')}
            >
                <i className="bi bi-grid-fill"></i>
                <span>Rooms</span>
            </button>

            <button
                className={`nav-item ${view === 'game' ? 'active' : ''}`}
                onClick={() => setView('game')}
                disabled={!hasActiveGame}
                style={{ opacity: hasActiveGame ? 1 : 0.4 }}
            >
                <i className="bi bi-controller"></i>
                <span>Game</span>
            </button>

            <button
                className={`nav-item ${view === 'profile' ? 'active' : ''}`}
                onClick={() => setView('profile')}
            >
                <i className="bi bi-person-fill"></i>
                <span>Profile</span>
            </button>

            <button
                className={`nav-item ${view === 'settings' ? 'active' : ''}`}
                onClick={() => setView('settings')}
            >
                <i className="bi bi-gear-fill"></i>
                <span>Settings</span>
            </button>
        </nav>
    );
};

export default BottomNavigation;
