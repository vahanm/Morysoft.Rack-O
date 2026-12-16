// What the rack rows show (Gameplay canvas): points per slot, the earned run, chains of next numbers and whether
// each card fits its place. Display only; the server keeps the rules and the scores.
import { powerParts, powerPoints, resolveJokers } from './rules';

/** The rack's numbers with each Joker as the number it counts as (Powerful mode, scored as by a player who has not
 *  won: powerful). The deck size gives the players. */
export function valuesOf(cards: number[], deckSize: number, powerful = false): number[] {
  const players = Math.max(2, Math.min(4, Math.round((deckSize - 20) / 10)));
  return resolveJokers(cards, players, powerful ? (r) => powerPoints(powerParts(r), players, false) : undefined);
}

/** Slots 0…9 from the bottom; how many count from slot 0 while each is higher than the one before. */
export function runLength(cards: number[]): number {
  let n = 0;
  while (n < cards.length && (n === 0 || cards[n]! > cards[n - 1]!)) n++;
  return n;
}

/** For each slot, the chain [first, last] it is in (`min` or more next numbers in neighbouring slots), or null. */
export function chains(cards: number[], min = 3): ([number, number] | null)[] {
  const out: ([number, number] | null)[] = cards.map(() => null);
  let start = 0;
  for (let i = 1; i <= cards.length; i++) {
    if (i < cards.length && cards[i] === cards[i - 1]! + 1) continue;
    if (i - start >= min) for (let k = start; k < i; k++) out[k] = [start, i - 1];
    start = i;
  }
  return out;
}

/** 'ok' when the card is in its slot's band of the deck, 'up' when it belongs higher, 'down' when lower. */
export function fit(card: number, slot: number, deckSize: number, slots = 10): 'ok' | 'up' | 'down' {
  const band = deckSize / slots;
  const lo = slot * band + 1 - band;
  const hi = (slot + 1) * band + band;
  if (card > hi) return 'up';
  if (card < lo) return 'down';
  return 'ok';
}

/** Left edge of a number along its row: 1 at the far left, the deck's top card at the far right. */
export function along(card: number, deckSize: number): number {
  return deckSize > 1 ? (card - 1) / (deckSize - 1) : 0;
}