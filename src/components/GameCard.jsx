import React from 'react';

const GameCard = ({
    number,
    index,
    score,
    isCorrect,
    sequence,
    disabled,
    onClick
}) => {
    const getGradient = (seq) => {
        if (seq === 1) return 'linear-gradient(135deg, #00d2d3 0%, #01a3a4 100%)'; // Odd sequence
        if (seq === 2) return 'linear-gradient(135deg, #6c5ce7 0%, #341f97 100%)'; // Even sequence
        return 'linear-gradient(135deg, #2d3436 0%, #000000 100%)'; // Normal
    };

    return (
        <div
            className={`game-card ${disabled ? 'disabled' : ''} ${isCorrect ? 'correct' : ''}`}
            onClick={() => !disabled && onClick(index)}
            style={{
                background: getGradient(sequence),
                opacity: disabled ? 0.6 : 1,
                border: isCorrect ? '2px solid #00d2d3' : '1px solid rgba(255,255,255,0.1)'
            }}
        >
            <div className="card-badge">
                {score} PTS
            </div>
            <div className="card-number">
                {number}
            </div>

            {isCorrect && (
                <div
                    className="correct-indicator"
                    style={{
                        position: 'absolute',
                        bottom: '8px',
                        right: '8px',
                        color: '#00d2d3',
                        fontSize: '0.8rem'
                    }}
                >
                    <i className="bi bi-check-circle-fill"></i>
                </div>
            )}
        </div>
    );
};

export default GameCard;
