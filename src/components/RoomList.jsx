import React from 'react';

const RoomList = ({ rooms, roomId, onSelectRoom }) => {
    return (
        <div className="container" style={{ paddingTop: '2rem' }}>
            <div className="room-list-header">
                <h1 className="room-list-title">Available Game Rooms</h1>
                <button
                    className="btn-premium btn-primary btn-create-room"
                    onClick={() => alert("Coming soon: Create your own room!")}
                >
                    <i className="bi bi-plus-circle"></i> Create Room
                </button>
            </div>

            <div className="room-grid">
                {rooms.map((room) => (
                    <div
                        key={room.roomId}
                        className={`glass-panel room-card ${room.roomId === roomId ? 'active' : ''}`}
                    >
                        <h3 className="room-name">
                            <i className="bi bi-door-open-fill" style={{ color: 'var(--accent-orange)', marginRight: '8px' }}></i>
                            {room.roomId}
                        </h3>

                        <div className="room-details">
                            <div className="detail-item">
                                <i className="bi bi-people"></i>
                                <span>Players: <strong>{room.playersCount}</strong></span>
                            </div>
                            <div className="detail-item">
                                <i className="bi bi-controller"></i>
                                <span>Games: <strong>{room.playedGamesCount}</strong></span>
                            </div>
                            <div className="detail-item">
                                <i className="bi bi-person-badge"></i>
                                <span>Organizer: <strong>{room.organizer === 'ME' ? 'ME' : room.organizer}</strong></span>
                            </div>
                        </div>

                        <button
                            className={`btn-premium room-join-btn ${room.roomId === roomId ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => onSelectRoom(room.roomId)}
                            disabled={room.roomId === roomId}
                        >
                            {room.roomId === roomId ? 'PLAYING NOW' : 'JOIN ROOM'}
                        </button>
                    </div>
                ))}
            </div>

            {rooms.length === 0 && (
                <div className="empty-rooms-state">
                    <i className="bi bi-inbox empty-icon"></i>
                    <p>No active rooms found. Create one to get started!</p>
                </div>
            )}
        </div>
    );
};

export default RoomList;
