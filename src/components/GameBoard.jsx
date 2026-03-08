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
            <div className="container shadow-lg lobby-container glass-panel">
                <h2 className="lobby-title">{roomInfo?.display_name || 'Game Lobby'}</h2>

                <div className="lobby-info">
                    <p className="invitation-id">Invitation ID: <strong>{roomInfo?.roomId}</strong></p>
                    <p>Players joined: <strong>{playersCount} / 4</strong></p>
                </div>

                <div className="sharing-section">
                    <button
                        className="btn-premium btn-secondary lobby-invite-btn"
                        onClick={() => setShowShare(!showShare)}
                    >
                        <i className="bi bi-share-fill"></i> {showShare ? 'HIDE INVITE INFO' : 'INVITE FRIENDS'}
                    </button>

                    {showShare && (
                        <div className="share-controls">
                            <div className="qr-container">
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shareUrl)}`}
                                    alt="Room QR Code"
                                    className="qr-image"
                                />
                            </div>

                            <div className="share-input-group">
                                <input
                                    type="text"
                                    readOnly
                                    value={shareUrl}
                                    className="form-input share-url-input"
                                />
                                <button className="btn-premium btn-primary share-copy-btn" onClick={handleCopyLink}>
                                    <i className="bi bi-clipboard"></i>
                                </button>
                            </div>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Share this link or QR code with your friends to join</p>
                        </div>
                    )}
                </div>

                {isOrganizer ? (
                    <div>
                        <p className="organizer-hint">As the organizer, you can start the game once players have joined.</p>
                        <button
                            className="btn-premium btn-primary"
                            disabled={playersCount < 2}
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-play-fill"></i> START GAME
                        </button>
                        {playersCount < 2 && <p className="start-error-msg">Need at least 2 players to start</p>}
                    </div>
                ) : (
                    <div className="lobby-invite-status">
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
        <div className="container game-board-main">
            {matchWinner && (
                <div className="match-winner-overlay">
                    <div className="glass-panel match-champion-card">
                        <div className="champion-icon-wrapper">
                            <i className="bi bi-star-fill champion-icon-main"></i>
                            <i className="bi bi-trophy-fill champion-icon-sub"></i>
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
                <div className="winner-overlay">
                    <div className="glass-panel winner-card">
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

            <div className="glass-panel main-board-panel">
                <div className="game-board-header">
                    <div>
                        <h2 className="game-title">{roomInfo?.display_name || roomInfo?.roomId || 'Game Table'}</h2>
                        <div className="game-subtitle">
                            Available Cards: 1 - {20 + (Object.keys(game.players || {}).length * 10)}
                        </div>
                    </div>

                    <div className="game-controls">
                        <div className={`turn-indicator glass-panel ${isMyTurn ? 'active pulse' : 'waiting'}`}>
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
                        className={`glass-panel stockpile-card ${isMyTurn && !game.new_card && !loading ? 'active' : 'disabled'}`}
                        onClick={() => !game.new_card && isMyTurn && !loading && performAction('new_card')}
                    >
                        {loading && !game.new_card ? (
                            <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                        ) : (
                            <>
                                <i className="bi bi-stack" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></i>
                                {settings.show_closed_cards && game.closed_cards?.length > 0 ? (
                                    <div className="text-accent stockpile-top-info">Top: {game.closed_cards[0]}</div>
                                ) : 'STOCKPILE'}
                                <div className="stockpile-count">{game.closed_cards?.length || 0}</div>
                            </>
                        )}
                    </div>

                    <div className="game-card table-card open-card">
                        <div className="card-badge">OPEN</div>
                        <div className="card-number">{settings.show_open_cards ? (game.open_cards?.[0] || '?') : '??'}</div>
                    </div>

                    {game.new_card && (
                        <div className="new-draw-container">
                            <div className="game-card table-card new-draw-card">
                                <div className="card-badge">NEW DRAW</div>
                                <div className="card-number">
                                    {isMyTurn || settings.show_new_card ? game.new_card : '??'}
                                </div>
                            </div>
                            {isMyTurn && (
                                <button
                                    className="btn-premium btn-secondary discard-btn"
                                    disabled={loading}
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
                <div className="player-status-grid">
                    {Object.entries(game.players || {}).map(([id]) => (
                        <div
                            key={id}
                            className={`player-status-card ${id === user.uid ? 'local-player' : ''} ${game.turn === id ? 'active-turn' : ''}`}
                        >
                            <div className="player-name-wrapper">
                                {game.turn === id && <i className="bi bi-circle-fill pulse turn-dot"></i>}
                                <span style={{ color: id === user.uid ? 'var(--secondary-glow)' : 'white' }}>
                                    {playerProfiles[id]?.player_name || id.slice(0, 8)} {id === user.uid && '(You)'}
                                </span>
                            </div>

                            <div className="player-stats">
                                <div className="stat-row">
                                    <span>Total Score:</span>
                                    <strong className="player-score-total">{totalScores[id] || 0}</strong>
                                </div>
                                {settings.show_player_score && (
                                    <div className="stat-row">
                                        <span>Round Score:</span>
                                        <strong>{roundScores[id] || 0}</strong>
                                    </div>
                                )}
                            </div>

                            <div className="player-mini-rack">
                                {settings.show_player_cards ? (
                                    <div className="mini-rack">
                                        {game.player_cards[id]?.map((c, idx) => (
                                            <div key={idx} className="mini-card">
                                                {c}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="mini-progress-container">
                                        <div
                                            className="mini-progress-fill"
                                            style={{ width: `${(game.player_cards[id]?.length || 0) * 10}%` }}
                                        ></div>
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
