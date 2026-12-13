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
    onClick,
    style,
    maxCards = 60,
    isRackCard = false,
    isConfirming = false,
    onConfirm,
    onCancel,
    swapWithNumber
}) => {
    const getSequenceClass = (seq) => {
        if (seq === 1) return 'seq-1';
        if (seq === 2) return 'seq-2';
        return 'seq-normal';
    };

    const marginLeftPct = isRackCard && typeof number === 'number' ? ((number - 1) / Math.max(1, maxCards - 1)) * 85 : 0;

    const handleKeyDown = (e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !disabled && !isLoading && onClick) {
            e.preventDefault();
            onClick(index);
        }
    };

    return (
        <div
            role="button"
            tabIndex={disabled || isLoading ? -1 : 0}
            className={`game-card ${disabled ? 'disabled' : ''} ${isCorrect ? 'correct' : ''} ${isLoading ? 'loading' : ''} ${getSequenceClass(sequence)}`}
            onClick={() => !disabled && !isLoading && onClick && onClick(index)}
            onKeyDown={handleKeyDown}
            style={{
                ...style,
                '--card-opacity': (disabled || (isLoading && !showSpinner)) ? 0.6 : 1,
                '--card-border': isCorrect ? '2px solid #00d2d3' : (showSpinner ? '2px solid var(--secondary-glow)' : '1px solid rgba(255,255,255,0.1)'),
                '--content-filter': isLoading ? 'blur(2px)' : 'none',
                '--content-opacity': showSpinner ? 0.3 : 1,
                cursor: (disabled || isLoading) ? 'default' : 'pointer'
            }}
        >
            <div className="card-content-wrapper" style={isRackCard ? { width: '100%', display: 'flex' } : {}}>
                {!isRackCard && (
                    <div className="card-badge">
                        {score} <span className="card-badge-unit">PTS</span>
                    </div>
                )}
                <div className="card-number" style={isRackCard ? { marginLeft: `${marginLeftPct}%`, fontSize: '1.4rem', lineHeight: '1' } : {}}>
                    {number}
                </div>
            </div>

            {showSpinner && (
                <div className="card-loader-overlay">
                    <div className="spinner-border spinner-border-sm text-info" role="status"></div>
                </div>
            )}

            {isConfirming && (
                <div className="card-confirm-overlay" onClick={(e) => e.stopPropagation()}>
                    <div className="confirm-overlay-title">
                        <i className="bi bi-shield-fill-exclamation text-info"></i>
                        <span>Swap {number} with {swapWithNumber}?</span>
                    </div>
                    <div className="confirm-overlay-actions">
                        <button
                            type="button"
                            className="btn-confirm-action btn-confirm-yes"
                            onClick={(e) => {
                                e.stopPropagation();
                                onConfirm && onConfirm(index);
                            }}
                            title="Confirm Swap"
                        >
                            <i className="bi bi-check-lg"></i>
                        </button>
                        <button
                            type="button"
                            className="btn-confirm-action btn-confirm-no"
                            onClick={(e) => {
                                e.stopPropagation();
                                onCancel && onCancel();
                            }}
                            title="Cancel Swap"
                        >
                            <i className="bi bi-x-lg"></i>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GameCard;

