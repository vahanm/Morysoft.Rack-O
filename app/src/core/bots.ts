// Bot players for games on this device. A bot decides only from what a player at the table can see: its own rack,
// the top discard and the card it drew. Pure functions: the same inputs give the same move (Easy's slips come from a
// seeded number passed in), so they can be tested.
import { RACK_SIZE, WIN_ABOVE, score, type Move } from './rules.ts';

export type Level = 'easy' | 'normal' | 'hard';

/** Where a card belongs in a sorted rack of this deck: the middle of slot i's share of the numbers. */
const ideal = (slot: number, deck: number) => ((slot + 0.5) * deck) / RACK_SIZE;

/** Longest run of next numbers (7, 8, 9) in neighbouring slots, anywhere in the rack. */
function longestRun(rack: number[]): number {
  let best = 1, run = 1;
  for (let i = 1; i < rack.length; i++) {
    run = rack[i] === rack[i - 1]! + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * How good a rack looks to a bot of this level (higher is better): cards near their places, neighbours in order,
 * points, and runs of next numbers (with 2 players a full rack needs a run of 3 to win, so every level wants them).
 */
export function value(rack: number[], deck: number, players: number, level: Level): number {
  let off = 0, pairs = 0;
  for (let i = 0; i < rack.length; i++) off += Math.abs(rack[i]! - ideal(i, deck));
  for (let i = 1; i < rack.length; i++) if (rack[i]! > rack[i - 1]!) pairs++;
  const run = longestRun(rack) - 1;
  const near = -(off / deck) * 10;
  if (level === 'easy') return near + pairs * 0.3 + run * (players === 2 ? 1.2 : 0.3);
  const points = score(rack, players);
  const v = near + pairs * 0.7 + points / 20 + run * (players === 2 ? 1.6 : 0.5);
  if (level === 'normal') return v;
  // Hard also plays for the bonuses: longer runs and a long ordered start count more.
  return v;
}
/** The best slot for a card and how much better the rack gets; a winning slot always comes first. */
export function bestSlot(rack: number[], card: number, deck: number, players: number, level: Level): { slot: number; gain: number; wins: boolean } {
  const now = value(rack, deck, players, level);
  let best = { slot: 0, gain: -Infinity, wins: false };
  for (let slot = 0; slot < rack.length; slot++) {
    const next = [...rack];
    next[slot] = card;
    const wins = score(next, players) > WIN_ABOVE;
    const gain = value(next, deck, players, level) - now;
    if ((wins && !best.wins) || (wins === best.wins && gain > best.gain)) best = { slot, gain, wins };
  }
  return best;
}

/** What a draw is worth on average: the gain of the best place for each card the bot has not seen (0 if discarded). */
function drawWorth(rack: number[], top: number, deck: number, players: number): number {
  let sum = 0, n = 0;
  for (let card = 1; card <= deck; card++) {
    if (card === top || rack.includes(card)) continue;
    sum += Math.max(0, bestSlot(rack, card, deck, players, 'hard').gain);
    n++;
  }
  return n ? sum / n : 0;
}

const TAKE = { easy: 1.2, normal: 0.8, hard: 0.6 };
const PLACE = { easy: 0.2, normal: 0.05, hard: 0.05 };

/**
 * The bot's next move. Before drawing: take the top discard when it helps enough, else draw. With a drawn card: put
 * it where it helps most, or discard it. `luck` (0 to 1) makes Easy slip now and then.
 */
export function botMove(input: { rack: number[]; top: number | null; drawn: number | null; deck: number; players: number; level: Level; canDraw: boolean; luck: number }): Move {
  const { rack, top, drawn, deck, players, level, canDraw, luck } = input;
  if (drawn === null) {
    if (top !== null) {
      const take = bestSlot(rack, top, deck, players, level);
      const slip = level === 'easy' && luck < 0.15;
      // Hard weighs the sure card against what a draw would bring on average (over the cards it has not seen).
      const bar = level === 'hard' ? drawWorth(rack, top, deck, players) : TAKE[level];
      if (take.wins || (!slip && take.gain > bar) || !canDraw) return { type: 'swap', source: 'discard', slot: take.slot };
    }
    return { type: 'draw' };
  }
  const place = bestSlot(rack, drawn, deck, players, level);
  if (place.wins) return { type: 'swap', source: 'drawn', slot: place.slot };
  if (level === 'easy' && luck > 0.85) return { type: 'discard' };
  // Now and then any bot tries a small step back, so two bots never stay stuck on racks they cannot improve.
  const bar = luck < 0.08 ? PLACE[level] - 0.6 : PLACE[level];
  return place.gain > bar ? { type: 'swap', source: 'drawn', slot: place.slot } : { type: 'discard' };
}
