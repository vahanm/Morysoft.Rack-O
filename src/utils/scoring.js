export const calculateRoundScore = (cards, playersCount) => {
    if (!cards || cards.length === 0) return 0;

    let last = -1;
    let sequenceSize = 0;
    let longestRun = 1;
    let currentRun = 1;

    for (const card of cards) {
        if (card < last) break;

        if (card === last + 1) {
            currentRun++;
        } else {
            if (currentRun > longestRun) longestRun = currentRun;
            currentRun = 1;
        }

        if (currentRun > longestRun) longestRun = currentRun;
        last = card;
        sequenceSize++;
    }

    if (playersCount === 2) {
        // 2 players: 5 pts per card in order. If all 10 in order, check for run bonus >= 3
        return sequenceSize * 5 + (sequenceSize === 10 && longestRun > 2 ? 25 * Math.pow(2, Math.max(longestRun - 3, 0)) : 0);
    } else {
        // 3+ players: 5 pts per card in order. If all 10 in order, +25 bonus + specific run bonuses
        return sequenceSize * 5 + (sequenceSize === 10 ? 25 * ((longestRun > 2 ? Math.pow(2, Math.max(longestRun - 2, 0)) : 0) + 1) : 0);
    }
};

export const calculateTotalScores = (history, playersCount) => {
    const totals = {};
    if (!history || !Array.isArray(history)) return totals;

    const validHistory = history.filter(h => h && h.player_cards);

    validHistory.forEach(round => {
        Object.entries(round.player_cards).forEach(([uid, cards]) => {
            if (!totals[uid]) totals[uid] = 0;
            totals[uid] += calculateRoundScore(cards, playersCount);
        });
    });

    return totals;
};
