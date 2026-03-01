import React from 'react';

const Navbar = ({ view, rooms, roomId, setView, playerProfile, playerEmoji, logout }) => {
    return (
        <nav className="glass-panel" style={{
            margin: '1rem',
            padding: '0.8rem 1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            position: 'sticky',
            top: '1rem',
            zIndex: 100,
            backdropFilter: 'blur(15px)'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <h2 style={{
                    margin: 0,
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: 'var(--primary-glow)',
                    background: 'linear-gradient(to right, #6c5ce7, #00d2d3)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontFamily: 'Outfit'
                }}>
                    RACK-O ONLINE
                </h2>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        className={`btn-premium ${view === 'rooms' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setView('rooms')}
                        style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem' }}
                    >
                        <i className="bi bi-grid-3x3-gap"></i> Rooms
                    </button>
                    {roomId && (
                        <button
                            className={`btn-premium ${view === 'game' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setView('game')}
                            style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem' }}
                        >
                            <i className="bi bi-controller"></i> Active Game
                        </button>
                    )}
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {playerProfile && (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.8rem',
                        background: 'rgba(255,255,255,0.05)',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        border: '1px solid var(--glass-border)'
                    }}>
                        {playerEmoji && (
                            <img
                                src={playerEmoji.src}
                                alt={playerEmoji.code}
                                style={{ width: '22px', height: '22px' }}
                            />
                        )}
                        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{playerProfile.player_name || 'Player'}</span>
                    </div>
                )}

                <button
                    className="btn-premium btn-secondary"
                    onClick={() => setView('rules')}
                    style={{ padding: '0.4rem', borderRadius: '50%', width: '32px', height: '32px', border: 'none' }}
                    title="How to Play"
                >
                    <i className="bi bi-question-circle"></i>
                </button>

                <button
                    className="btn-premium btn-secondary"
                    onClick={logout}
                    style={{ padding: '0.4rem', borderRadius: '50%', width: '32px', height: '32px', border: 'none', color: '#ff7675' }}
                    title="Logout"
                >
                    <i className="bi bi-box-arrow-right"></i>
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
