import React from 'react';
import GameCard from './GameCard';

const GameBoard = ({ game, user, playerProfiles, playerScores, performAction }) => {
    if (!game || !user) return <div className="container shadow-lg p-5 glass-panel text-center">Loading game state...</div>;

    const myCards = game.player_cards[user.uid] || [];
    const isMyTurn = game.turn === user.uid;
    const winner = game.winner || false;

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
                        <h2 className="game-title">Game Table</h2>
                        <div className="game-subtitle">Available Cards: 1 - 50</div>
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
                            onClick={() => performAction('action', { value: 'new_game' })}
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
                        STOCKPILE
                        <div style={{ fontWeight: 800 }}>{game.closed_cards?.length || 0}</div>
                    </div>

                    <div className="game-card table-card open-card" style={{ background: 'var(--card-gradient)' }}>
                        <div className="card-badge">OPEN</div>
                        <div className="card-number">{game.open_cards?.[0] || '?'}</div>
                    </div>

                    {game.new_card && (
                        <div className="game-card table-card new-draw-card" style={{ background: 'linear-gradient(135deg, #00d2d3 0%, #01a3a4 100%)' }}>
                            <div className="card-badge">NEW DRAW</div>
                            <div className="card-number">{game.new_card}</div>
                        </div>
                    )}
                </div>

                {/* My Hand */}
                <h3 className="section-title rack-header">
                    YOUR RACK <span className="rack-score">Score: <strong>{playerScores[user.uid] || 0}</strong> pts</span>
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
                            <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>Score: <strong>{playerScores[id] || 0}</strong></div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--secondary-glow)', marginTop: '4px' }}>
                                Cards: {game.player_cards[id]?.length || 0} / 10
                            </div>
                        </div>
                    ))}
                </div>
            </div>

        </div >
    );
};

export default GameBoard;
