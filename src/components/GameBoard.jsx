import React, { useState } from 'react';
import GameCard from './GameCard';

const GameBoard = ({ game, roomInfo, user, playerProfiles, roundScores, totalScores, matchWinner, loading, performAction }) => {
    const [showShare, setShowShare] = useState(false);
    const [pendingIndex, setPendingIndex] = useState(null);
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
        let isCorrect = true;
        let cumulativeCorrect = true;
        let colorIndex = 0;
        let inRun = false;

        for (let j = 0; j <= i; j++) {
            const current = cards[j];
            const prev = j > 0 ? cards[j - 1] : -1;
            const next = j < 9 ? cards[j + 1] : -1;

            if (current < prev) {
                cumulativeCorrect = false;
            }

            if (j === i) {
                isCorrect = cumulativeCorrect;
            }

            // Consecutive Run logic (for alternating colors)
            if (current === prev + 1 || current === next - 1) {
                if (!inRun && current === next - 1) {
                    colorIndex = (colorIndex + 1) % 2;
                    inRun = true;
                }
            } else {
                inRun = false;
            }
        }

        // Final sequence coloring bit
        const nc = i < 9 ? cards[i + 1] : -1;
        const pc = i > 0 ? cards[i - 1] : -1;
        let sequence = 0;
        if (n === nc - 1 || n === pc + 1) {
            // We need to keep the state for THIS specific card
            // actually, the color index logic needs careful tracking. 
            // simplest: use (colorIndex + 1) for the run color.
        }

        // Simpler consecutive logic for now:
        let runColor = 0;
        let lastRunEnd = -1;
        for (let j = 0; j <= i; j++) {
            if (cards[j] === cards[j - 1] + 1) {
                // still in same run
            } else if (cards[j] === cards[j + 1] - 1) {
                // start of new run
                runColor = (runColor + 1) % 2;
            } else {
                // not in run
            }
        }

        return {
            sequence: (n === nc - 1 || n === pc + 1) ? runColor + 1 : 0,
            isCorrect: isCorrect
        };
    };

    return (
        <div className="container" style={{ paddingTop: '2rem', position: 'relative' }}>
            {matchWinner && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(45deg, rgba(108, 92, 231, 0.95), rgba(0, 210, 211, 0.95))',
                    backdropFilter: 'blur(12px)',
                    zIndex: 2000,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '2rem'
                }}>
                    <div className="glass-panel" style={{ padding: '4rem', maxWidth: '600px', border: '3px solid white', boxShadow: '0 0 50px rgba(255,255,255,0.3)' }}>
                        <div style={{ position: 'relative', display: 'inline-block', marginBottom: '2rem' }}>
                            <i className="bi bi-star-fill" style={{ fontSize: '6rem', color: '#feca57' }}></i>
                            <i className="bi bi-trophy-fill" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '2.5rem', color: 'white' }}></i>
                        </div>
                        <h2 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '0.5rem', color: 'white' }}>MATCH CHAMPION!</h2>
                        <h3 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#feca57' }}>
                            {playerProfiles[matchWinner]?.player_name || matchWinner.slice(0, 8)}
                        </h3>
                        <p style={{ fontSize: '1.2rem', opacity: 1, marginBottom: '3rem', color: 'white' }}>
                            First to reach 500 points with a score of <strong>{totalScores[matchWinner]}</strong>!
                        </p>
                        <button
                            className="btn-premium btn-primary"
                            style={{ fontSize: '1.2rem', padding: '1.2rem 3rem', background: 'white', color: '#6c5ce7', fontWeight: 800 }}
                            onClick={() => performAction('new_set')}
                        >
                            <i className="bi bi-arrow-counterclockwise"></i> START NEW MATCH
                        </button>
                    </div>
                </div>
            )}

            {winner && !matchWinner && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.8)',
                    backdropFilter: 'blur(8px)',
                    zIndex: 1000,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '2rem'
                }}>
                    <div className="glass-panel" style={{ padding: '3rem', maxWidth: '500px', border: '2px solid var(--secondary-glow)' }}>
                        <i className="bi bi-trophy-fill" style={{ fontSize: '4rem', color: 'var(--secondary-glow)', marginBottom: '1rem', display: 'block' }}></i>
                        <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>RACK-O!</h2>
                        <h3 style={{ opacity: 0.8, marginBottom: '2rem' }}>
                            {playerProfiles[winner]?.player_name || winner.slice(0, 8)} won the round!
                        </h3>
                        <button
                            className="btn-premium btn-primary"
                            style={{ fontSize: '1.2rem', padding: '1rem 2rem' }}
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-play-circle-fill"></i> START NEXT ROUND
                        </button>
                    </div>
                </div>
            )}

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
                        onClick={() => !game.new_card && isMyTurn && !loading && performAction('new_card')}
                        style={{
                            opacity: isMyTurn && !game.new_card && !loading ? 1 : 0.6,
                            cursor: isMyTurn && !game.new_card && !loading ? 'pointer' : 'default',
                            position: 'relative'
                        }}>
                        {loading && !game.new_card ? (
                            <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                        ) : (
                            <>
                                <i className="bi bi-stack" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></i>
                                {settings.show_closed_cards && game.closed_cards?.length > 0 ? (
                                    <div className="text-accent" style={{ fontSize: '0.9rem' }}>Top: {game.closed_cards[0]}</div>
                                ) : 'STOCKPILE'}
                                <div style={{ fontWeight: 800 }}>{game.closed_cards?.length || 0}</div>
                            </>
                        )}
                    </div>

                    <div className="game-card table-card open-card" style={{ background: 'var(--card-gradient)' }}>
                        <div className="card-badge">OPEN</div>
                        <div className="card-number">{settings.show_open_cards ? (game.open_cards?.[0] || '?') : '??'}</div>
                    </div>

                    {game.new_card && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <div className="game-card table-card new-draw-card" style={{ background: 'linear-gradient(135deg, #00d2d3 0%, #01a3a4 100%)' }}>
                                <div className="card-badge">NEW DRAW</div>
                                <div className="card-number">
                                    {isMyTurn || settings.show_new_card ? game.new_card : '??'}
                                </div>
                            </div>
                            {isMyTurn && (
                                <button
                                    className="btn-premium btn-secondary"
                                    disabled={loading}
                                    style={{ fontSize: '0.7rem', padding: '0.5rem', width: '100%', borderColor: '#ff7675', color: '#ff7675' }}
                                    onClick={() => performAction('selected_card', { value: -1 })}
                                >
                                    {loading ? (
                                        <div className="spinner-border spinner-border-sm" role="status"></div>
                                    ) : (
                                        <><i className="bi bi-trash"></i> DISCARD</>
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* My Hand */}
                <h3 className="section-title rack-header">
                    YOUR RACK {settings.show_player_score && (
                        <span className="rack-score">Round: <strong>{roundScores[user.uid] || 0}</strong> / Total: <strong>{totalScores[user.uid] || 0}</strong></span>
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
                                isLoading={loading}
                                showSpinner={pendingIndex === i}
                                onClick={async (idx) => {
                                    setPendingIndex(idx);
                                    try {
                                        await performAction('selected_card', { value: idx });
                                    } finally {
                                        setPendingIndex(null);
                                    }
                                }}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Players Status Section */}
            <div className="glass-panel opponents-section">
                <h3 className="section-title">Players Status</h3>
                <div className="opponents-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
                    {Object.entries(game.players || {}).map(([id]) => (
                        <div
                            key={id}
                            className={`player-status-card ${id === user.uid ? 'local-player' : ''} ${game.turn === id ? 'active-turn' : ''}`}
                            style={{
                                padding: '1rem 1.2rem',
                                border: game.turn === id ? '2px solid var(--accent-orange)' : '1px solid var(--glass-border)',
                                position: 'relative',
                                background: id === user.uid ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
                                borderRadius: '15px'
                            }}
                        >
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                {game.turn === id && <i className="bi bi-circle-fill pulse" style={{ color: 'var(--accent-orange)', fontSize: '0.6rem' }}></i>}
                                <span style={{ color: id === user.uid ? 'var(--secondary-glow)' : 'white' }}>
                                    {playerProfiles[id]?.player_name || id.slice(0, 8)} {id === user.uid && '(You)'}
                                </span>
                            </div>

                            <div className="player-stats" style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem', opacity: 0.8, marginBottom: '0.8rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Total Score:</span>
                                    <strong style={{ color: 'var(--primary-glow)' }}>{totalScores[id] || 0}</strong>
                                </div>
                                {settings.show_player_score && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Round Score:</span>
                                        <strong>{roundScores[id] || 0}</strong>
                                    </div>
                                )}
                            </div>

                            <div className="player-mini-rack">
                                {settings.show_player_cards ? (
                                    <div style={{ display: 'flex', gap: '3px', overflow: 'hidden' }}>
                                        {game.player_cards[id]?.map((c, idx) => (
                                            <div
                                                key={idx}
                                                className="mini-card"
                                                style={{
                                                    flex: 1,
                                                    height: '18px',
                                                    background: 'rgba(255,255,255,0.1)',
                                                    borderRadius: '3px',
                                                    fontSize: '0.6rem',
                                                    textAlign: 'center',
                                                    lineHeight: '18px',
                                                    color: 'rgba(255,255,255,0.9)',
                                                    border: '1px solid rgba(255,255,255,0.05)'
                                                }}
                                            >
                                                {c}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="mini-progress-bar-container" style={{ background: 'rgba(255,255,255,0.05)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{
                                            width: `${(game.player_cards[id]?.length || 0) * 10}%`,
                                            height: '100%',
                                            background: 'var(--secondary-glow)',
                                            transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                                        }}></div>
                                    </div>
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
