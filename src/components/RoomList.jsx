import React from 'react';

const RoomList = ({ rooms, roomId, onSelectRoom }) => {
    return (
        <div className="container" style={{ paddingTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 800 }}>Available Game Rooms</h1>
                <button
                    className="btn-premium btn-primary"
                    style={{ fontSize: '0.9rem', padding: '0.6rem 1.2rem' }}
                    onClick={() => alert("Coming soon: Create your own room!")}
                >
                    <i className="bi bi-plus-circle"></i> Create Room
                </button>
            </div>

            <div className="grid-auto">
                {rooms.map((room) => (
                    <div
                        key={room.roomId}
                        className="glass-panel"
                        style={{
                            padding: '1.2rem',
                            transition: 'all 0.3s ease',
                            border: room.roomId === roomId ? '2px solid var(--primary-glow)' : '1px solid var(--glass-border)',
                            background: room.roomId === roomId ? 'rgba(108, 92, 231, 0.1)' : 'var(--glass-bg)'
                        }}
                    >
                        <h3 style={{
                            margin: '0 0 1rem 0',
                            fontSize: '1rem',
                            fontWeight: 700,
                            color: 'rgba(255,255,255,0.9)'
                        }}>
                            Room: {room.roomId}
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>
                                <i className="bi bi-people"></i>
                                <span>Players: <strong>{room.playersCount}</strong></span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>
                                <i className="bi bi-controller"></i>
                                <span>Games: <strong>{room.playedGamesCount}</strong></span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)' }}>
                                <i className="bi bi-person-badge"></i>
                                <span>Organizer: <strong>{room.organizer === 'ME' ? 'ME' : room.organizer.slice(0, 8)}...</strong></span>
                            </div>
                        </div>

                        <button
                            className={`btn-premium ${room.roomId === roomId ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ width: '100%', fontSize: '0.8rem', padding: '0.6rem' }}
                            onClick={() => onSelectRoom(room.roomId)}
                            disabled={room.roomId === roomId}
                        >
                            {room.roomId === roomId ? 'PLAYING NOW' : 'JOIN ROOM'}
                        </button>
                    </div>
                ))}
            </div>

            {rooms.length === 0 && (
                <div style={{
                    textAlign: 'center',
                    padding: '4rem',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '16px',
                    border: '1px dashed rgba(255,255,255,0.1)'
                }}>
                    <i className="bi bi-inbox" style={{ fontSize: '3rem', opacity: 0.3, marginBottom: '1rem', display: 'block' }}></i>
                    <p style={{ opacity: 0.5 }}>No active rooms found. Create one to get started!</p>
                </div>
            )}
        </div>
    );
};

export default RoomList;
