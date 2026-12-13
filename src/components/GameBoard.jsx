import React, { useState, useEffect } from 'react';
import GameCard from './GameCard';

const GameBoard = ({ game, roomInfo, user, playerProfiles, roundScores, totalScores, matchWinner, loading, performAction }) => {
    const [showShare, setShowShare] = useState(false);
    const [pendingIndex, setPendingIndex] = useState(null);
    const [confirmingIndex, setConfirmingIndex] = useState(null);
    const [touchSafeMode, setTouchSafeMode] = useState(() => {
        return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(pointer: coarse)').matches;
    });

    useEffect(() => {
        setConfirmingIndex(null);
    }, [game?.turn]);

    if (!user) return null;

    if (!game) {
        const isOrganizer = roomInfo?.organizer === user.uid;
        const playersCount = roomInfo?.playersCount || 0;
        const shareUrl = window.location.origin + window.location.pathname + '?join=' + roomInfo?.roomId;

        const handleCopyLink = () => {
            navigator.clipboard.writeText(shareUrl);
            alert("Invite link copied to clipboard!");
        };

        const handleShare = async () => {
            if (navigator.share) {
                try {
                    await navigator.share({
                        title: 'Rack-O Online',
                        text: `Join my Rack-O game: ${roomInfo?.display_name || 'Game Lobby'}`,
                        url: shareUrl
                    });
                } catch (err) {
                    console.error("Error sharing:", err);
                }
            } else {
                handleCopyLink();
            }
        };

        return (
            <div className="container shadow-lg lobby-container glass-panel">
                <h2 className="lobby-title">{roomInfo?.display_name || 'Game Lobby'}</h2>

                <div className="lobby-info">
                    <p className="invitation-id">Invitation ID: <strong>{roomInfo?.roomId}</strong></p>
                    <p>Players joined: <strong>{playersCount} / 4</strong></p>
                    {roomInfo?.created_at && (
                        <p className="room-created-at">Created: <strong>{new Date(roomInfo.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong></p>
                    )}
                    <div className="lobby-players-list">
                        {roomInfo?.players && Object.keys(roomInfo.players).map(uid => (
                            <div key={uid} className="lobby-player-tag">
                                {uid === roomInfo.organizer && <i className="bi bi-person-workspace organizer-icon" title="Organizer"></i>}
                                <span>{playerProfiles[uid]?.player_name || 'Joining...'}</span>
                                {uid === user.uid && <small> (You)</small>}
                            </div>
                        ))}
                    </div>

                    {roomInfo?.settings && (
                        <div className="lobby-settings-preview">
                            <span className="settings-preview-label">Game Settings</span>
                            <div className="settings-badges">
                                {Object.entries(roomInfo.settings).map(([key, enabled]) => {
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
                        </div>
                    )}
                </div>

                {isOrganizer ? (
                    <>
                        <div className="sharing-section">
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
                                    <button className="btn-premium btn-primary share-copy-btn" onClick={handleCopyLink} title="Copy Link">
                                        <i className="bi bi-clipboard"></i>
                                    </button>
                                    {navigator.share && (
                                        <button className="btn-premium btn-secondary share-copy-btn" onClick={handleShare} title="Share Link">
                                            <i className="bi bi-share"></i>
                                        </button>
                                    )}
                                </div>
                                <p className="share-hint">Share this link or QR code with your friends to join</p>
                            </div>
                        </div>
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
                    </>
                ) : (
                    <div className="lobby-invite-status">
                        <div className="spinner-border spinner-border-sm text-info lobby-spinner" role="status"></div>
                        <span className="waiting-msg">Waiting for the organizer to start the game...</span>
                    </div>
                )}
            </div>
        );
    }

    const myCards = game.player_cards[user.uid] || [];
    const playersIds = game.players ? Object.keys(game.players) : (game.player_cards ? Object.keys(game.player_cards) : (roomInfo?.players ? Object.keys(roomInfo.players) : []));
    const isMyTurn = game.turn === user.uid;
    const turnPlayerName = playerProfiles[game.turn]?.player_name || (game.turn ? game.turn.slice(0, 8) : 'Someone');
    let turnsBeforeMeText = "";

    if (!isMyTurn && playersIds.length > 1) {
        const myIndex = playersIds.indexOf(user.uid);
        const currentTurnIndex = playersIds.indexOf(game.turn);
        if (myIndex !== -1 && currentTurnIndex !== -1) {
            const turnsBeforeMe = (myIndex - currentTurnIndex + playersIds.length) % playersIds.length - 1;
            if (turnsBeforeMe === 0) {
                turnsBeforeMeText = "You are next!";
            } else {
                turnsBeforeMeText = `${turnsBeforeMe} player${turnsBeforeMe > 1 ? 's' : ''} before you`;
            }
        }
    }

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

            if (current === prev + 1 || current === next - 1) {
                if (!inRun && current === next - 1) {
                    colorIndex = (colorIndex + 1) % 2;
                    inRun = true;
                }
            } else {
                inRun = false;
            }
        }

        const nc = i < 9 ? cards[i + 1] : -1;
        const pc = i > 0 ? cards[i - 1] : -1;
        
        let runColor = 0;
        for (let j = 0; j <= i; j++) {
            if (cards[j] === cards[j - 1] + 1) {
                // still in same run
            } else if (cards[j] === cards[j + 1] - 1) {
                runColor = (runColor + 1) % 2;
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
                        <h2 className="match-winner-title">MATCH CHAMPION!</h2>
                        <h3 className="match-winner-name">
                            {playerProfiles[matchWinner]?.player_name || matchWinner.slice(0, 8)}
                        </h3>
                        <p className="match-winner-stats">
                            First to reach 500 points with a score of <strong>{totalScores[matchWinner]}</strong>!
                        </p>
                        <button
                            className="btn-premium btn-primary btn-match-new"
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
                        <i className="bi bi-trophy-fill winner-overlay-icon"></i>
                        <h2 className="round-winner-title">RACK-O!</h2>
                        <h3 className="round-winner-subtitle">
                            {playerProfiles[winner]?.player_name || winner.slice(0, 8)} won the round!
                        </h3>
                        <button
                            className="btn-premium btn-primary btn-next-round"
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-play-circle-fill"></i> START NEXT ROUND
                        </button>
                    </div>
                </div>
            )}

            <div className={`turn-indicator glass-panel ${isMyTurn ? 'active pulse' : 'waiting'}`}>
                {isMyTurn ? (
                    <><i className="bi bi-star-fill"></i> YOUR TURN</>
                ) : (
                    <span>
                        <i className="bi bi-person-fill"></i> {turnPlayerName}'s turn
                        {turnsBeforeMeText && <small style={{ opacity: 0.8, marginLeft: '8px' }}>({turnsBeforeMeText})</small>}
                    </span>
                )}
            </div>
            <div className="glass-panel main-board-panel">
                <div className="game-board-header">
                    <div>
                        <h2 className="game-title">{roomInfo?.display_name || roomInfo?.roomId || 'Game Table'}</h2>
                        <div className="game-subtitle">
                            Available Cards: 1 - {20 + (playersIds.length * 10)}
                        </div>
                    </div>

                    <div className="game-controls">
                        <button
                            className="btn-premium btn-primary btn-new-game"
                            onClick={() => performAction('new_game')}
                        >
                            <i className="bi bi-plus-circle"></i> NEW GAME
                        </button>
                    </div>
                </div>

                {/* Stockpile History (at top) */}
                {settings.show_closed_cards && game.closed_cards?.length > 0 && (
                    <div className="history-section at-top">
                        <h4 className="section-title history-title">Stockpile Sequence</h4>
                        <div className="history-list stockpile-list">
                            {game.closed_cards.map((num, i) => (
                                <div key={i} className={`history-card stockpile-hist-card ${i === 0 ? 'is-top-card' : ''}`}>
                                    {num}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Discard History (at bottom) */}
                {settings.show_open_cards && game.open_cards?.length > 1 && (
                    <div className="history-section at-bottom">
                        <h4 className="section-title history-title">Discard History</h4>
                        <div className="history-list discard-list">
                            {game.open_cards.slice(1).map((num, i) => (
                                <div key={i} className="history-card discard-hist-card">
                                    {num}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Table Cards */}
                <div className="table-cards-container rack-container">
                    {game.new_card && (
                        <div className="rack-slot" style={{ zIndex: 12 }}>
                            <div className="rack-slot-score" style={{ fontSize: '0.8rem', color: '#00d2d3' }}>NEW</div>
                            <GameCard
                                number={isMyTurn || settings.show_new_card ? game.new_card : '??'}
                                index={-2}
                                sequence={1}
                                disabled={!isMyTurn}
                                isLoading={false}
                                maxCards={20 + (playersIds.length * 10)}
                                isRackCard={true}
                                style={{ boxShadow: 'none' }}
                            />
                            {isMyTurn && (
                                <button
                                    className="btn-premium btn-secondary discard-btn"
                                    disabled={loading}
                                    onClick={() => performAction('selected_card', { value: -1 })}
                                    style={{ position: 'absolute', bottom: '10px', right: '10px', width: 'auto', padding: '0.4rem 0.8rem', fontSize: '0.75rem', zIndex: 20 }}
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

                    <div className="rack-slot" style={{ zIndex: 11 }}>
                        <div className="rack-slot-score" style={{ fontSize: '0.8rem' }}>OPEN</div>
                        <GameCard
                            number={settings.show_open_cards ? (game.open_cards?.[0] || '?') : '??'}
                            index={-1}
                            sequence={0}
                            disabled={true}
                            isLoading={false}
                            maxCards={20 + (playersIds.length * 10)}
                            isRackCard={true}
                            style={{ boxShadow: 'none' }}
                        />
                    </div>

                    <div className="rack-slot" style={{ zIndex: 10 }}>
                        <div className="rack-slot-score" style={{ fontSize: '0.8rem' }}>DECK</div>
                        <div
                            className={`game-card ${isMyTurn && !game.new_card && !loading ? 'active' : 'disabled'} seq-normal`}
                            onClick={() => !game.new_card && isMyTurn && !loading && performAction('new_card')}
                            style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-start', padding: '10px 20px', borderRadius: '12px', opacity: (isMyTurn && !game.new_card && !loading) ? 1 : 0.6, cursor: (isMyTurn && !game.new_card && !loading) ? 'pointer' : 'default', borderStyle: 'dashed' }}
                        >
                            {loading && !game.new_card ? (
                                <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                            ) : (
                                <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}><i className="bi bi-stack" style={{ marginRight: '8px' }}></i> DECK</span>
                                    <span style={{ fontSize: '1.2rem', color: 'var(--primary-glow)' }}>{game.closed_cards?.length || 0}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* My Hand */}
                <h3 className="section-title rack-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>YOUR RACK</span>
                        {settings.show_player_score && (
                            <span className="rack-score" style={{ opacity: 0.8, fontSize: '0.85rem' }}>
                                Round: <strong>{roundScores[user.uid] || 0}</strong> / Total: <strong>{totalScores[user.uid] || 0}</strong>
                            </span>
                        )}
                    </div>
                    <div 
                        className={`touch-safe-toggle ${touchSafeMode ? 'active' : ''}`} 
                        onClick={() => {
                            setConfirmingIndex(null);
                            setTouchSafeMode(!touchSafeMode);
                        }}
                        title={touchSafeMode ? "Touch Safe Mode: Swapping requires confirmation" : "Touch Safe Mode: Instantly swap on click"}
                    >
                        <i className={`bi ${touchSafeMode ? 'bi-shield-fill-check' : 'bi-shield-x'}`} style={{ fontSize: '1rem' }}></i>
                        <span>Touch Safe Mode</span>
                    </div>
                </h3>
                <div className="rack-container">
                    {myCards.map((num, i) => {
                        const { sequence, isCorrect } = getCardStatus(num, i, myCards);
                        return (
                            <div 
                                key={i} 
                                className={`rack-slot ${confirmingIndex === i ? 'confirming' : ''}`} 
                                style={{ zIndex: confirmingIndex === i ? 100 : 10 - i }}
                            >
                                <div className="rack-slot-score">{i === 0 ? '5' : (i === 1 ? '10' : (i + 1) * 5)}</div>
                                <GameCard
                                    number={num}
                                    index={i}
                                    score={(i + 1) * 5}
                                    isCorrect={isCorrect}
                                    sequence={sequence}
                                    disabled={!isMyTurn || !!winner}
                                    isLoading={loading}
                                    showSpinner={pendingIndex === i}
                                    maxCards={20 + (playersIds.length * 10)}
                                    isRackCard={true}
                                    isConfirming={confirmingIndex === i}
                                    swapWithNumber={game.new_card || (game.open_cards?.[0] || '?')}
                                    onConfirm={async (idx) => {
                                        setConfirmingIndex(null);
                                        setPendingIndex(idx);
                                        try {
                                            await performAction('selected_card', { value: idx });
                                        } finally {
                                            setPendingIndex(null);
                                        }
                                    }}
                                    onCancel={() => {
                                        setConfirmingIndex(null);
                                    }}
                                    onClick={async (idx) => {
                                        if (touchSafeMode) {
                                            if (confirmingIndex === idx) {
                                                setConfirmingIndex(null);
                                                setPendingIndex(idx);
                                                try {
                                                    await performAction('selected_card', { value: idx });
                                                } finally {
                                                    setPendingIndex(null);
                                                }
                                            } else {
                                                setConfirmingIndex(idx);
                                            }
                                        } else {
                                            setPendingIndex(idx);
                                            try {
                                                await performAction('selected_card', { value: idx });
                                            } finally {
                                                setPendingIndex(null);
                                            }
                                        }
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Players Status Section */}
            <div className="glass-panel opponents-section">
                <h3 className="section-title">Players Status</h3>
                <div className="player-status-grid">
                    {playersIds.map((id) => (
                        <div
                            key={id}
                            className={`player-status-card ${id === user.uid ? 'local-player' : ''} ${game.turn === id ? 'active-turn' : ''}`}
                        >
                            <div className="player-name-wrapper">
                                {game.turn === id && <i className="bi bi-circle-fill pulse turn-dot"></i>}
                                <span className={id === user.uid ? 'player-name-local' : 'player-name-other'}>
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
                                            style={{ '--progress-width': `${(game.player_cards[id]?.length || 0) * 10}%` }}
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
