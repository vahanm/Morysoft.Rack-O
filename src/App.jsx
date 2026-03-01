import React, { useState, useEffect } from 'react';
import { useGameState } from './hooks/useGameState';
import Navbar from './components/Navbar';
import RoomList from './components/RoomList';
import GameBoard from './components/GameBoard';
import LoginView from './components/LoginView';
import './App.css';

function App() {
    const state = useGameState();
    const { user, view, setView, rooms, roomId, game, history, roomSettings, playerProfiles, emoji, selectRoom } = state;

    const playerScores = {}; // We could re-calculate this in the hook if needed

    return (
        <div className="App dark-theme">
            {user && (
                <Navbar
                    view={view}
                    rooms={rooms}
                    roomId={roomId}
                    setView={setView}
                    playerProfile={playerProfiles[user.uid]}
                    playerEmoji={state.playerEmoji}
                    logout={state.logout}
                />
            )}

            <main>
                {view === 'login' && !user && (
                    <LoginView
                        login={state.login}
                        register={state.register}
                        loading={state.loading}
                        error={state.error}
                    />
                )}

                {view === 'rooms' && user && (
                    <RoomList
                        rooms={rooms}
                        roomId={roomId}
                        onSelectRoom={selectRoom}
                    />
                )}

                {view === 'game' && user && (
                    <GameBoard
                        game={game}
                        user={user}
                        playerProfiles={playerProfiles}
                        playerScores={playerScores}
                        performAction={state.performAction}
                    />
                )}

                {view === 'rules' && <RulesView />}
            </main>

            <footer style={{
                padding: '3rem',
                textAlign: 'center',
                fontSize: '0.75rem',
                opacity: 0.3,
                letterSpacing: '1px'
            }}>
                RACK-O ONLINE &bull; 2026 EDITION &bull; REACT POWERED
            </footer>
        </div>
    );
}



const RulesView = () => (
    <div className="container">
        <div className="glass-panel" style={{ padding: '3rem' }}>
            <h1 style={{ fontWeight: 800, marginBottom: '1.5rem' }}>How to Play Rack-O</h1>
            <div style={{ fontSize: '0.95rem', lineHeight: '1.8', opacity: 0.8 }}>
                <p>The objective of Rack-O is to be the first player to score 500 points or more by arranging your cards in numerical order from low to high.</p>
                <ul>
                    <li>Rack-O cards are numbered from 1 to 60.</li>
                    <li>Arrange cards from low (left) to high (right).</li>
                    <li>Draw from the stockpile or discard pile each turn.</li>
                    <li>Round ends when a player gets all ten cards in order.</li>
                    <li>"Rack-O" scores 75 points plus bonuses for runs.</li>
                </ul>
            </div>
        </div>
    </div>
);

export default App;
