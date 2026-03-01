import React, { useState } from 'react';
import GameCard from './GameCard';

const GameBoard = ({ game, roomInfo, user, playerProfiles, playerScores, performAction }) => {
    const [showShare, setShowShare] = useState(false);
    if (!user) return null;

    if (!game) {
        const isOrganizer = roomInfo?.organizer === user.uid;
        const playersCount = roomInfo?.playersCount || 0;
        const shareUrl = window.location.origin + window.location.pathname + '?join=' + roomInfo?.roomId;

        const handleCopyLink = () => {
            navigator.clipboard.writeText(shareUrl);
            alert("Invite link copied to clipboard!");
        };

        return (
            <div className="container shadow-lg p-5 glass-panel text-center" style={{ marginTop: '2rem' }}>
                <h2 style={{ fontWeight: 800, marginBottom: '0.5rem' }}>{roomInfo?.display_name || 'Game Lobby'}</h2>

                <div style={{ fontSize: '1.1rem', marginBottom: '2rem', opacity: 0.8 }}>
                    <p style={{ fontSize: '0.9rem', opacity: 0.6 }}>Invitation ID: <strong>{roomInfo?.roomId}</strong></p>
                    <p>Players joined: <strong>{playersCount} / 4</strong></p>
                </div>

                <div className="sharing-section" style={{ marginBottom: '2.5rem', background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '15px', border: '1px solid var(--glass-border)' }}>
                    <button
                        className="btn-premium btn-secondary"
                        style={{ marginBottom: '1rem', fontSize: '0.85rem' }}
                        onClick={() => setShowShare(!showShare)}
                    >
                        <i className="bi bi-share-fill"></i> {showShare ? 'HIDE INVITE INFO' : 'INVITE FRIENDS'}
                    </button>

                    {showShare && (
                        <div className="share-controls" style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                            <div style={{ background: 'white', padding: '10px', borderRadius: '10px' }}>
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shareUrl)}`}
                                    alt="Room QR Code"
                                    style={{ display: 'block' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '0.5rem', width: '100%', maxWidth: '400px' }}>
                                <input
                                    type="text"
                                    readOnly
                                    value={shareUrl}
                                    className="form-input"
                                    style={{ margin: 0, fontSize: '0.8rem', flexGrow: 1 }}
                                />
                                <button className="btn-premium btn-primary" style={{ padding: '0 1rem' }} onClick={handleCopyLink}>
                                    <i className="bi bi-clipboard"></i>
                                </button>
                            </div>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Share this link or QR code with your friends to join</p>
                        </div>
                    )}
                </div>

                {isOrganizer ? (
                    <div>
                        <p style={{ marginBottom: '1.5rem', opacity: 0.6 }}>As the organizer, you can start the game once players have joined.</p>
                        <button
                            className="btn-premium btn-primary"
                            disabled={playersCount < 2}
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-play-fill"></i> START GAME
                        </button>
                        {playersCount < 2 && <p style={{ fontSize: '0.8rem', marginTop: '10px', color: 'var(--accent-orange)' }}>Need at least 2 players to start</p>}
                    </div>
                ) : (
                    <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                        <div className="spinner-border spinner-border-sm text-info" role="status" style={{ marginRight: '10px' }}></div>
                        <span style={{ opacity: 0.7 }}>Waiting for the organizer to start the game...</span>
                    </div>
                )}
            </div>
        );
    }

    const myCards = game.player_cards[user.uid] || [];
    const isMyTurn = game.turn === user.uid;
    const winner = game.winner || false;
    const settings = roomInfo?.settings || {
        show_closed_cards: false,
        show_new_card: true,
        show_open_cards: true,
        show_player_cards: true,
        show_player_score: true
    };

    const getCardStatus = (n, i, cards) => {
        const nc = i < 9 ? cards[i + 1] : -1;
        const pc = i > 0 ? cards[i - 1] : -1;
        let sequence = 0;
        if (n === nc - 1 || n === pc + 1) {
            sequence = (n % 2 === 0) ? 2 : 1;
        }
        return {
            sequence,
            isCorrect: i === 0 || n > cards[i - 1]
        };
    };

    return (
        <div className="container" style={{ paddingTop: '2rem' }}>

            <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
                <div className="game-board-header">
                    <div>
                        <h2 className="game-title">{roomInfo?.display_name || roomInfo?.roomId || 'Game Table'}</h2>
                        <div className="game-subtitle">
                            Available Cards: 1 - {20 + (Object.keys(game.players || {}).length * 10)}
                        </div>
                    </div>

                    <div className="game-controls">
                        <div className={`turn-indicator glass-panel ${isMyTurn ? 'pulse' : ''}`} style={{
                            color: isMyTurn ? 'var(--secondary-glow)' : 'rgba(255,255,255,0.4)',
                            border: isMyTurn ? '1px solid var(--secondary-glow)' : '1px solid var(--glass-border)'
                        }}>
                            {isMyTurn ? <><i className="bi bi-star-fill"></i> YOUR TURN</> : 'WAITING...'}
                        </div>

                        <button
                            className="btn-premium btn-primary btn-new-game"
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-plus-circle"></i> NEW GAME
                        </button>
                    </div>
                </div>

                {/* Table Cards */}
                <div className="table-cards-container">
                    <div
                        className="glass-panel stockpile-card"
                        onClick={() => !game.new_card && isMyTurn && performAction('new_card')}
                        style={{
                            opacity: isMyTurn && !game.new_card ? 1 : 0.6,
                            cursor: isMyTurn && !game.new_card ? 'pointer' : 'default'
                        }}>
                        <i className="bi bi-stack" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></i>
                        {settings.show_closed_cards && game.closed_cards?.length > 0 ? (
                            <div className="text-accent" style={{ fontSize: '0.9rem' }}>Top: {game.closed_cards[0]}</div>
                        ) : 'STOCKPILE'}
                        <div style={{ fontWeight: 800 }}>{game.closed_cards?.length || 0}</div>
                    </div>

                    <div className="game-card table-card open-card" style={{ background: 'var(--card-gradient)' }}>
                        <div className="card-badge">OPEN</div>
                        <div className="card-number">{settings.show_open_cards ? (game.open_cards?.[0] || '?') : '??'}</div>
                    </div>

                    {game.new_card && (
                        <div className="game-card table-card new-draw-card" style={{ background: 'linear-gradient(135deg, #00d2d3 0%, #01a3a4 100%)' }}>
                            <div className="card-badge">NEW DRAW</div>
                            <div className="card-number">
                                {isMyTurn || settings.show_new_card ? game.new_card : '??'}
                            </div>
                        </div>
                    )}
                </div>

                {/* My Hand */}
                <h3 className="section-title rack-header">
                    YOUR RACK {settings.show_player_score && (
                        <span className="rack-score">Score: <strong>{playerScores[user.uid] || 0}</strong> pts</span>
                    )}
                </h3>
                <div className="rack-container">
                    {myCards.map((num, i) => {
                        const { sequence, isCorrect } = getCardStatus(num, i, myCards);
                        return (
                            <GameCard
                                key={i}
                                number={num}
                                index={i}
                                score={(i + 1) * 5}
                                isCorrect={isCorrect}
                                sequence={sequence}
                                disabled={!isMyTurn || !!winner}
                                onClick={(idx) => performAction('selected_card', { value: idx })}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Opponents Section */}
            <div className="glass-panel opponents-section">
                <h3 className="section-title">Opponents</h3>
                <div className="opponents-list">
                    {Object.entries(game.players || {}).filter(([id]) => id !== user.uid).map(([id]) => (
                        <div key={id} className="glass-panel" style={{ padding: '0.8rem 1.2rem', minWidth: '150px', border: game.turn === id ? '1px solid var(--accent-orange)' : '1px solid var(--glass-border)' }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                                {id === game.turn && <i className="bi bi-circle-fill" style={{ color: 'var(--accent-orange)', fontSize: '0.5rem', marginRight: '5px' }}></i>}
                                {playerProfiles[id]?.player_name || id.slice(0, 8)}
                            </div>

                            {settings.show_player_score && (
                                <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>Score: <strong>{playerScores[id] || 0}</strong></div>
                            )}

                            <div style={{ fontSize: '0.7rem', color: 'var(--secondary-glow)', marginTop: '4px' }}>
                                {settings.show_player_cards ? (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px', marginTop: '5px' }}>
                                        {game.player_cards[id]?.map((c, idx) => (
                                            <span key={idx} style={{ background: 'rgba(255,255,255,0.1)', padding: '1px 3px', borderRadius: '2px' }}>{c}</span>
                                        ))}
                                    </div>
                                ) : (
                                    `Cards: ${game.player_cards[id]?.length || 0} / 10`
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

        </div >
    );
};

export default GameBoard;
