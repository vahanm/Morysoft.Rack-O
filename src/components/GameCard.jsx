import React from 'react';

const GameCard = ({
    number,
    index,
    score,
    isCorrect,
    sequence,
    disabled,
    isLoading,
    showSpinner,
    onClick
}) => {
    const getGradient = (seq) => {
        if (seq === 1) return 'linear-gradient(135deg, #00d2d3 0%, #01a3a4 100%)'; // Odd sequence
        if (seq === 2) return 'linear-gradient(135deg, #6c5ce7 0%, #341f97 100%)'; // Even sequence
        return 'linear-gradient(135deg, #2d3436 0%, #000000 100%)'; // Normal
    };

    return (
        <button
            type="button"
            className={`game-card ${disabled ? 'disabled' : ''} ${isCorrect ? 'correct' : ''} ${isLoading ? 'loading' : ''}`}
            onClick={() => !disabled && !isLoading && onClick(index)}
            disabled={disabled || isLoading}
            style={{
                background: getGradient(sequence),
                opacity: (disabled || (isLoading && !showSpinner)) ? 0.6 : 1,
                border: isCorrect ? '2px solid #00d2d3' : (showSpinner ? '2px solid var(--secondary-glow)' : '1px solid rgba(255,255,255,0.1)'),
                padding: 0,
                outline: 'none',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease'
            }}
        >
            <div style={{ filter: isLoading ? 'blur(2px)' : 'none', transition: 'filter 0.3s ease', opacity: showSpinner ? 0.3 : 1 }}>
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
                            fontSize: '0.8rem',
                            pointerEvents: 'none'
                        }}
                    >
                        <i className="bi bi-check-circle-fill"></i>
                    </div>
                )}
            </div>

            {showSpinner && (
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0,0,0,0.2)',
                    zIndex: 10
                }}>
                    <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                </div>
            )}
        </button>
    );
};

export default GameCard;
