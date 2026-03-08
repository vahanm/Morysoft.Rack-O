import React from 'react';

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

export default RulesView;
