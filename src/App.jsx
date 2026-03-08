import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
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
    const navigate = useNavigate();
    const location = useLocation();

    const {
        user, rooms, roomId, game, history,
        roomSettings, playerProfiles, emoji, selectRoom,
        performAction, joinRoom, loading, error, logout, login, register
    } = state;

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const joinId = urlParams.get('join');
        if (joinId && user && roomId !== joinId) {
            console.log("Attempting to join room from URL:", joinId);
            joinRoom(joinId)
                .then(() => {
                    window.history.replaceState({}, document.title, window.location.pathname);
                    navigate(`/game/${joinId}`);
                })
                .catch(err => {
                    console.error("Failed to join from URL:", err);
                    window.history.replaceState({}, document.title, window.location.pathname);
                });
        }
    }, [user, roomId, navigate]);

    // Handle auth redirection
    useEffect(() => {
        if (!loading) {
            if (!user && location.pathname !== '/login') {
                navigate('/login');
            } else if (user && location.pathname === '/login') {
                navigate('/rooms');
            }
        }
    }, [user, loading, location.pathname, navigate]);

    const userProfile = (user && playerProfiles) ? playerProfiles[user.uid] : null;
    const emojiArray = Array.isArray(emoji) ? emoji : (emoji ? Object.values(emoji) : []);
    const userEmoji = (userProfile && emojiArray && emojiArray.find) ? emojiArray.find(e => e.code === userProfile.player_emoji) : null;

    // Calculate Scores
    const playersIds = game?.players ? Object.keys(game.players) : (game?.player_cards ? Object.keys(game.player_cards) : (rooms?.find(r => r.roomId === roomId)?.players ? Object.keys(rooms.find(r => r.roomId === roomId).players) : []));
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

    const handleSelectRoom = (id) => {
        selectRoom(id);
        navigate(`/game/${id}`);
    };

    return (
        <div className="App dark-theme">
            {user && (
                <Navbar
                    rooms={rooms}
                    roomId={roomId}
                    playerProfile={userProfile}
                    playerEmoji={userEmoji}
                    logout={logout}
                />
            )}

            <main>
                <Routes>
                    <Route path="/login" element={
                        !user ? (
                            <LoginView
                                login={login}
                                register={register}
                                loading={loading}
                                error={error}
                            />
                        ) : <Navigate to="/rooms" />
                    } />

                    <Route path="/rooms" element={
                        user ? (
                            <RoomList
                                rooms={rooms}
                                roomId={roomId}
                                onSelectRoom={handleSelectRoom}
                                performAction={performAction}
                                playerProfiles={playerProfiles}
                                joinRoom={joinRoom}
                            />
                        ) : <Navigate to="/login" />
                    } />

                    <Route path="/game/:id" element={
                        user ? (
                            <GameBoardWrapper
                                game={game}
                                rooms={rooms}
                                selectRoom={selectRoom}
                                user={user}
                                playerProfiles={playerProfiles}
                                roundScores={roundScores}
                                totalScores={totalScores}
                                matchWinner={gameMatchWinner}
                                loading={loading}
                                performAction={performAction}
                            />
                        ) : <Navigate to="/login" />
                    } />

                    <Route path="/profile" element={
                        user ? (
                            <div className="container">
                                <div className="glass-panel profile-card">
                                    <div className="profile-avatar-wrapper">
                                        {userEmoji ? (
                                            <img src={userEmoji.src} alt={userEmoji.code} className="profile-avatar-img" />
                                        ) : (
                                            <i className="bi bi-person-circle profile-avatar-icon"></i>
                                        )}
                                    </div>
                                    <h2 className="mb-2">Player Profile</h2>
                                    <div className="profile-name">
                                        {userProfile?.player_name || 'Anonymous'}
                                    </div>
                                    <div className="glass-panel profile-meta-panel">
                                        <p className="profile-meta-text">Member since 2026</p>
                                    </div>
                                    <button className="btn-premium btn-secondary profile-logout-btn" onClick={logout}>
                                        <i className="bi bi-box-arrow-right"></i> LOGOUT
                                    </button>
                                </div>
                            </div>
                        ) : <Navigate to="/login" />
                    } />

                    <Route path="/settings" element={
                        user ? (
                            <div className="container">
                                <div className="glass-panel settings-card">
                                    <h2 className="mb-4 text-center">App Settings</h2>
                                    <p className="settings-placeholder">Customization and theme options coming soon.</p>
                                </div>
                            </div>
                        ) : <Navigate to="/login" />
                    } />

                    <Route path="/rules" element={<RulesView />} />

                    <Route path="/" element={<Navigate to={user ? "/rooms" : "/login"} />} />
                </Routes>
            </main>

            {user && (
                <BottomNavigation
                    roomId={roomId}
                />
            )}

            <footer className={`app-footer ${user ? 'app-footer-spacing' : 'app-footer-no-spacing'}`}>
                RACK-O ONLINE &bull; 2026 EDITION &bull; REACT POWERED
            </footer>
        </div>
    );
}

// Wrapper to sync roomId from URL
const GameBoardWrapper = ({ game, rooms, selectRoom, ...props }) => {
    const { id } = useParams();
    useEffect(() => {
        if (id) selectRoom(id);
    }, [id, selectRoom]);

    return (
        <GameBoard
            game={game}
            roomInfo={rooms ? rooms.find(r => r.roomId === id) : null}
            {...props}
        />
    );
};



const RulesView = () => (
    <div className="container">
        <div className="glass-panel rules-card">
            <h1 className="rules-title">How to Play Rack-O Online</h1>

            <div className="rules-content">
                <section className="rules-section">
                    <h3 className="rules-section-title">Objective</h3>
                    <p>The first player to reach <strong>500 points</strong> wins! You score points by arranging your 10 cards in numerical order from low (left) to high (right).</p>
                </section>

                <section className="rules-section">
                    <h3 className="rules-section-title">The Deck</h3>
                    <p>The number of cards in the deck scales with the number of players to keep the game balanced:</p>
                    <ul className="accent-list">
                        <li><strong>2 Players:</strong> 40 cards (1 - 40)</li>
                        <li><strong>3 Players:</strong> 50 cards (1 - 50)</li>
                        <li><strong>4 Players:</strong> 60 cards (1 - 60)</li>
                    </ul>
                </section>

                <section className="rules-section">
                    <h3 className="rules-section-title">Scoring Rules</h3>
                    <p>When someone gets a "Rack-O", the round ends and everyone's scores are calculated based on their racks:</p>

                    <div className="rules-bonus-card">
                        <h4 className="bonus-title">1. Sequence Points</h4>
                        <p>You score <strong>5 points</strong> for every card that is in ascending order starting from your first slot. The count stops as soon as a card is smaller than the one before it.</p>
                    </div>

                    <div className="rules-bonus-card">
                        <h4 className="bonus-title">2. Rack-O Bonus</h4>
                        <p>In standard games (3+ players), getting all 10 cards in order grants a base bonus of <strong>25 points</strong> (Total 75).</p>
                    </div>

                    <div className="rules-bonus-card">
                        <h4 className="bonus-title">3. Run Bonuses (The Pro Play)</h4>
                        <p>Having consecutive numbers (e.g., 20, 21, 22) within a full Rack-O grants massive additional bonuses:</p>
                        <ul className="accent-list">
                            <li><strong>Run of 3:</strong> +50 points</li>
                            <li><strong>Run of 4:</strong> +100 points</li>
                            <li><strong>Run of 5:</strong> +200 points</li>
                            <li><strong>Run of 6+:</strong> +400 points</li>
                        </ul>
                        <p className="pro-tip">* In 2-player games, the Rack-O bonus and runs are calculated with a unique multiplier based on run length (requires run of 3+ for bonus).</p>
                    </div>
                </section>

                <section>
                    <h3 className="rules-section-title">Gameplay</h3>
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
