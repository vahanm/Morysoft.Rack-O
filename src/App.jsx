import React, { useState, useEffect } from 'react';
import { useGameState } from './hooks/useGameState';
import Navbar from './components/Navbar';
import RoomList from './components/RoomList';
import GameBoard from './components/GameBoard';
import LoginView from './components/LoginView';
import BottomNavigation from './components/BottomNavigation';
import { calculateRoundScore, calculateTotalScores } from './utils/scoring';
import './App.css';

function App() {
    const state = useGameState();
    const {
        user, view, setView, rooms, roomId, game, history,
        roomSettings, playerProfiles, emoji, selectRoom,
        performAction, joinRoom, loading, error, logout, login, register
    } = state;

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const joinId = urlParams.get('join');
        if (joinId && user && !roomId) {
            console.log("Attempting to join room from URL:", joinId);
            joinRoom(joinId).catch(err => {
                console.error("Failed to join from URL:", err);
                // Clear the URL parameter so it doesn't keep trying
                window.history.replaceState({}, document.title, window.location.pathname);
            });
        }
    }, [user, roomId]);

    const userProfile = (user && playerProfiles) ? playerProfiles[user.uid] : null;
    const emojiArray = Array.isArray(emoji) ? emoji : (emoji ? Object.values(emoji) : []);
    const userEmoji = (userProfile && emojiArray && emojiArray.find) ? emojiArray.find(e => e.code === userProfile.player_emoji) : null;

    // Calculate Scores
    const playersIds = game?.players ? Object.keys(game.players) : (rooms?.find(r => r.roomId === roomId)?.players ? Object.keys(rooms.find(r => r.roomId === roomId).players) : []);
    const playersCount = playersIds.length;

    const roundScores = {};
    if (game?.player_cards) {
        Object.entries(game.player_cards).forEach(([uid, cards]) => {
            roundScores[uid] = calculateRoundScore(cards, playersCount);
        });
    }

    const totalScores = calculateTotalScores(history, playersCount);

    // Match winner (reached 500 pts)
    const matchWinnerEntry = Object.entries(totalScores)
        .filter(([uid, score]) => score >= 500)
        .sort((a, b) => b[1] - a[1])[0];
    const gameMatchWinner = matchWinnerEntry ? matchWinnerEntry[0] : null;

    console.log("[App] State:", { view, hasUser: !!user, roomId, roomsCount: rooms?.length });

    return (
        <div className="App dark-theme">
            {user && (
                <Navbar
                    view={view}
                    rooms={rooms}
                    roomId={roomId}
                    setView={setView}
                    playerProfile={userProfile}
                    playerEmoji={userEmoji}
                    logout={logout}
                />
            )}

            <main>
                {view === 'login' && !user && (
                    <LoginView
                        login={login}
                        register={register}
                        loading={loading}
                        error={error}
                    />
                )}

                {view === 'rooms' && user && (
                    <RoomList
                        rooms={rooms}
                        roomId={roomId}
                        onSelectRoom={selectRoom}
                        performAction={performAction}
                        playerProfiles={playerProfiles}
                        joinRoom={joinRoom}
                    />
                )}

                {view === 'game' && user && (
                    <GameBoard
                        game={game}
                        roomInfo={rooms ? rooms.find(r => r.roomId === roomId) : null}
                        user={user}
                        playerProfiles={playerProfiles}
                        roundScores={roundScores}
                        totalScores={totalScores}
                        matchWinner={gameMatchWinner}
                        loading={loading}
                        performAction={performAction}
                    />
                )}

                {view === 'profile' && user && (
                    <div className="container">
                        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
                            <div style={{ marginBottom: '1.5rem' }}>
                                {userEmoji ? (
                                    <img src={userEmoji.src} alt={userEmoji.code} style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', padding: '15px' }} />
                                ) : (
                                    <i className="bi bi-person-circle" style={{ fontSize: '4rem', opacity: 0.2 }}></i>
                                )}
                            </div>
                            <h2 className="mb-2">Player Profile</h2>
                            <div style={{ fontSize: '1.4rem', marginBottom: '2rem', color: 'var(--primary-glow)', fontWeight: 700 }}>
                                {userProfile?.player_name || 'Anonymous'}
                            </div>
                            <div className="glass-panel" style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', marginBottom: '2rem' }}>
                                <p style={{ margin: 0, opacity: 0.6, fontSize: '0.9rem' }}>Member since 2026</p>
                            </div>
                            <button className="btn-premium btn-secondary" style={{ width: '100%', maxWidth: '200px', color: '#ff7675' }} onClick={logout}>
                                <i className="bi bi-box-arrow-right"></i> LOGOUT
                            </button>
                        </div>
                    </div>
                )}

                {view === 'settings' && user && (
                    <div className="container">
                        <div className="glass-panel" style={{ padding: '3rem' }}>
                            <h2 className="mb-4 text-center">App Settings</h2>
                            <p className="text-center" style={{ opacity: 0.6 }}>Customization and theme options coming soon.</p>
                        </div>
                    </div>
                )}

                {view === 'rules' && <RulesView />}
            </main>

            {user && (
                <BottomNavigation
                    view={view}
                    setView={setView}
                    hasActiveGame={!!roomId}
                />
            )}

            <footer style={{
                padding: '3rem',
                textAlign: 'center',
                fontSize: '0.75rem',
                opacity: 0.3,
                letterSpacing: '1px',
                marginBottom: user ? '80px' : '0'
            }}>
                RACK-O ONLINE &bull; 2026 EDITION &bull; REACT POWERED
            </footer>
        </div>
    );
}



const RulesView = () => (
    <div className="container">
        <div className="glass-panel" style={{ padding: '3rem' }}>
            <h1 style={{ fontWeight: 800, marginBottom: '2rem', textAlign: 'center' }}>How to Play Rack-O Online</h1>

            <div className="rules-content" style={{ fontSize: '0.95rem', lineHeight: '1.8', opacity: 0.9 }}>
                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ color: 'var(--secondary-glow)', fontWeight: 700 }}>Objective</h3>
                    <p>The first player to reach <strong>500 points</strong> wins! You score points by arranging your 10 cards in numerical order from low (left) to high (right).</p>
                </section>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ color: 'var(--secondary-glow)', fontWeight: 700 }}>The Deck</h3>
                    <p>The number of cards in the deck scales with the number of players to keep the game balanced:</p>
                    <ul className="accent-list">
                        <li><strong>2 Players:</strong> 40 cards (1 - 40)</li>
                        <li><strong>3 Players:</strong> 50 cards (1 - 50)</li>
                        <li><strong>4 Players:</strong> 60 cards (1 - 60)</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ color: 'var(--secondary-glow)', fontWeight: 700 }}>Scoring Rules</h3>
                    <p>When someone gets a "Rack-O", the round ends and everyone's scores are calculated based on their racks:</p>

                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '12px', marginBottom: '1rem' }}>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>1. Sequence Points</h4>
                        <p>You score <strong>5 points</strong> for every card that is in ascending order starting from your first slot. The count stops as soon as a card is smaller than the one before it.</p>
                    </div>

                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '12px', marginBottom: '1rem' }}>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>2. Rack-O Bonus</h4>
                        <p>In standard games (3+ players), getting all 10 cards in order grants a base bonus of <strong>25 points</strong> (Total 75).</p>
                    </div>

                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '12px' }}>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>3. Run Bonuses (The Pro Play)</h4>
                        <p>Having consecutive numbers (e.g., 20, 21, 22) within a full Rack-O grants massive additional bonuses:</p>
                        <ul className="accent-list">
                            <li><strong>Run of 3:</strong> +50 points</li>
                            <li><strong>Run of 4:</strong> +100 points</li>
                            <li><strong>Run of 5:</strong> +200 points</li>
                            <li><strong>Run of 6+:</strong> +400 points</li>
                        </ul>
                        <p style={{ fontSize: '0.8rem', fontStyle: 'italic', marginTop: '10px' }}>* In 2-player games, the Rack-O bonus and runs are calculated with a unique multiplier based on run length (requires run of 3+ for bonus).</p>
                    </div>
                </section>

                <section>
                    <h3 style={{ color: 'var(--secondary-glow)', fontWeight: 700 }}>Gameplay</h3>
                    <ul>
                        <li>On your turn, you can draw from the <strong>Stockpile</strong> (unknown) or the <strong>Open Card</strong>.</li>
                        <li>Replace any card in your rack with the drawn card, or discard the drawn card if you don't want it.</li>
                        <li>Strategize to create runs to maximize your score and reach 500 quickly!</li>
                    </ul>
                </section>
            </div>
        </div>
    </div>
);

export default App;
