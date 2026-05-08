import React, { useState } from 'react';

const RoomList = ({ rooms, roomId, onSelectRoom, performAction, playerProfiles, joinRoom }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [roomDisplayName, setRoomDisplayName] = useState('');
    const [inviteCode, setInviteCode] = useState('');
    const [settings, setSettings] = useState({
        show_closed_cards: false,
        show_new_card: true,
        show_open_cards: true,
        show_player_cards: true,
        show_player_score: true
    });

    const handleCreateRoom = () => {
        performAction('new_room', {
            display_name: roomDisplayName,
            created_at: new Date().toISOString(),
            ...settings
        });
        setIsModalOpen(false);
        setRoomDisplayName('');
    };

    const handleJoinById = () => {
        if (!inviteCode.trim()) return;
        joinRoom(inviteCode.trim()).catch(err => {
            alert("Could not join room. Please check the ID.");
        });
    };

    const toggleSetting = (key) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="container room-list-container">
            <div className="room-list-header room-list-header-wrapper">
                <h1 className="room-list-title">Available Game Rooms</h1>
                <button
                    className="btn-premium btn-primary btn-create-room"
                    onClick={() => setIsModalOpen(true)}
                >
                    <i className="bi bi-plus-circle"></i> Create Room
                </button>
            </div>

            <div className="glass-panel room-join-input-panel">
                <div className="join-input-wrapper">
                    <input
                        type="text"
                        className="form-input form-input-compact"
                        placeholder="Enter Invitation ID..."
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                    />
                </div>
                <button
                    className="btn-premium btn-secondary btn-join-action"
                    onClick={handleJoinById}
                    disabled={!inviteCode.trim()}
                >
                    JOIN BY ID
                </button>
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Create New Room</h2>

                        <div className="form-group">
                            <label>Room Display Name</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="e.g. Friday Night Fun..."
                                value={roomDisplayName}
                                onChange={e => setRoomDisplayName(e.target.value)}
                                autoFocus
                            />
                        </div>

                        <label className="settings-group-label">Game Settings</label>
                        <div className="settings-grid">
                            {Object.entries(settings).map(([key, value]) => (
                                <div key={key} className="setting-toggle" onClick={() => toggleSetting(key)}>
                                    <input type="checkbox" checked={value} readOnly />
                                    <span>{key.replace(/_/g, ' ').toUpperCase()}</span>
                                </div>
                            ))}
                        </div>

                        <div className="modal-footer">
                            <button className="btn-premium btn-secondary" onClick={() => setIsModalOpen(false)}>CANCEL</button>
                            <button className="btn-premium btn-primary" onClick={handleCreateRoom} disabled={!roomDisplayName.trim()}>CREATE ROOM</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="room-grid">
                {rooms.map((room) => (
                    <div
                        key={room.roomId}
                        className={`glass-panel room-card ${room.roomId === roomId ? 'active' : ''}`}
                    >
                        <h3 className="room-name">
                            <i className="bi bi-door-open-fill room-icon-accent"></i>
                            {room.display_name || room.roomId}
                        </h3>
                        {room.display_name && (
                            <div className="room-id-hint">
                                ID: {room.roomId}
                            </div>
                        )}

                        <div className="room-details">
                            <div className="detail-item">
                                <i className="bi bi-people"></i>
                                <span>Players: <strong>{room.playersCount}</strong> / 4</span>
                            </div>
                            <div className="detail-item">
                                <i className="bi bi-person-badge"></i>
                                <span>Organizer: <strong>{playerProfiles?.[room.organizer]?.player_name || 'Anonymous'}</strong></span>
                            </div>
                            {room.created_at && (
                                <div className="detail-item">
                                    <i className="bi bi-calendar-event"></i>
                                    <span>Created: <strong>{new Date(room.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong></span>
                                </div>
                            )}
                        </div>

                        <div className="settings-badges">
                            {room.settings && Object.entries(room.settings).map(([key, enabled]) => {
                                const labels = {
                                    show_closed_cards: 'CLOSED',
                                    show_new_card: 'NEW',
                                    show_open_cards: 'OPEN',
                                    show_player_cards: 'OPP C',
                                    show_player_score: 'OPP S'
                                };
                                return (
                                    <div key={key} className={`setting-badge ${enabled ? 'enabled' : ''}`} title={key.replace(/_/g, ' ')}>
                                        {labels[key] || key.split('_').pop().toUpperCase()}
                                    </div>
                                );
                            })}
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
