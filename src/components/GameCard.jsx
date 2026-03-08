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
    const getSequenceClass = (seq) => {
        if (seq === 1) return 'seq-1';
        if (seq === 2) return 'seq-2';
        return 'seq-normal';
    };

    return (
        <button
            type="button"
            className={`game-card ${disabled ? 'disabled' : ''} ${isCorrect ? 'correct' : ''} ${isLoading ? 'loading' : ''} ${getSequenceClass(sequence)}`}
            onClick={() => !disabled && !isLoading && onClick(index)}
            disabled={disabled || isLoading}
            style={{
                '--card-opacity': (disabled || (isLoading && !showSpinner)) ? 0.6 : 1,
                '--card-border': isCorrect ? '2px solid #00d2d3' : (showSpinner ? '2px solid var(--secondary-glow)' : '1px solid rgba(255,255,255,0.1)'),
                '--content-filter': isLoading ? 'blur(2px)' : 'none',
                '--content-opacity': showSpinner ? 0.3 : 1
            }}
        >
            <div className="card-content-wrapper">
                <div className="card-badge">
                    {score} <span className="card-badge-unit">PTS</span>
                </div>
                <div className="card-number">
                    {number}
                </div>
            </div>

            {showSpinner && (
                <div className="card-loader-overlay">
                    <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                </div>
            )}
        </button>
    );
};

export default GameCard;
