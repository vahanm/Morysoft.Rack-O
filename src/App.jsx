import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import { useGameState } from './hooks/useGameState';
import Navbar from './components/Navbar';
import LoginView from './components/LoginView';
import BottomNavigation from './components/BottomNavigation';
import { calculateRoundScore, calculateTotalScores } from './utils/scoring';
import './App.css';

// Lazy load components
const RoomList = lazy(() => import('./components/RoomList'));
const GameBoard = lazy(() => import('./components/GameBoard'));
const RulesView = lazy(() => import('./components/RulesView'));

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

    const isPublicRoute = location.pathname === '/rules';
    const showAuthModal = !user && !isPublicRoute;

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
                <Suspense fallback={
                    <div className="loading-placeholder">
                        <div className="loading-spinner-rings"></div>
                        <span>Initializing Rack-O...</span>
                    </div>
                }>
                    <Routes>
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
                            ) : null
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
                            ) : null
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
                            ) : null
                        } />

                        <Route path="/settings" element={
                            user ? (
                                <div className="container">
                                    <div className="glass-panel settings-card">
                                        <h2 className="mb-4 text-center">App Settings</h2>
                                        <p className="settings-placeholder">Customization and theme options coming soon.</p>
                                    </div>
                                </div>
                            ) : null
                        } />

                        <Route path="/rules" element={<RulesView />} />

                        <Route path="/" element={<Navigate to="/rooms" />} />
                    </Routes>
                </Suspense>

                {showAuthModal && (
                    <div className="modal-overlay auth-modal-overlay">
                        <LoginView
                            login={login}
                            register={register}
                            loading={loading}
                            error={error}
                        />
                    </div>
                )}
            </main>

            {
                user && (
                    <BottomNavigation
                        roomId={roomId}
                    />
                )
            }

            <footer className={`app-footer ${user ? 'app-footer-spacing' : 'app-footer-no-spacing'}`}>
                RACK-O ONLINE &bull; 2026 EDITION &bull; REACT POWERED
            </footer>
        </div >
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



export default App;
