import { useNavigate } from 'react-router-dom';

const Navbar = ({ rooms, roomId, playerProfile, playerEmoji, logout }) => {
    const navigate = useNavigate();

    return (
        <nav className="glass-panel navbar-main">
            <div className="nav-brand" onClick={() => navigate('/rooms')} style={{ cursor: 'pointer' }}>
                <h2 className="nav-logo">RACK-O ONLINE</h2>
            </div>

            <div className="nav-actions">
                {playerProfile && (
                    <div className="nav-user-badge" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
                        {playerEmoji && (
                            <img
                                src={playerEmoji.src}
                                alt={playerEmoji.code}
                                className="nav-user-emoji"
                            />
                        )}
                        <span className="nav-user-name">{playerProfile.player_name || 'Player'}</span>
                    </div>
                )}

                <button
                    className="btn-premium btn-secondary nav-btn-round"
                    onClick={() => navigate('/rules')}
                    title="How to Play"
                >
                    <i className="bi bi-question-circle"></i>
                </button>

                <button
                    className="btn-premium btn-secondary nav-btn-round nav-logout-btn"
                    onClick={logout}
                    title="Logout"
                >
                    <i className="bi bi-box-arrow-right"></i>
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
