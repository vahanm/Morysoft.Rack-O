<?php
// The game rules (docs/game-rules.md, docs/backend.md): pure functions, no database, HTTP, clock or globals, so the
// same inputs always give the same result. The API loads a round from MariaDB, calls these, and saves the result.
// PHP 7.4 compatible.
//
// A round is an array:
//   players   uids in seat order (the turn order)
//   seed      the shuffle seed
//   status    'playing', 'won' (a rack was completed) or 'ended' (stopped without a winner)
//   turn      uid whose turn it is; null once the round is over
//   deck      face-down pile, top first
//   discards  discard pile, top first
//   drawn     card drawn this turn and not placed yet, or null
//   racks     uid => 10 cards, left to right
//   move_no   moves made so far
//   winner    uid or null
declare(strict_types=1);

namespace Rungly\Rules;

const RACK_SIZE = 10;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
// A rack scoring more than this ends the round: a full ordered rack with 3-4 players, a full ordered rack with a
// run of 3 or more with 2 players (game-rules.md).
const WIN_ABOVE = 50;

// A move the rules refuse. reason is a short code the API returns and the app translates.
final class RuleError extends \DomainException
{
    /** @var string */
    public $reason;

    public function __construct(string $reason, string $message = '')
    {
        parent::__construct($message !== '' ? $message : $reason);
        $this->reason = $reason;
    }
}

// Cards 1 to 20 + 10 per player: 40, 50 or 60.
function deck_size(int $players): int
{
    if ($players < MIN_PLAYERS || $players > MAX_PLAYERS) {
        throw new RuleError('bad_player_count', "A round needs 2 to 4 players, not $players.");
    }
    return 20 + 10 * $players;
}

// xorshift32: a small seeded generator made of integer steps only, so a seed gives the same shuffle on every PHP
// version and platform (PHP's own shuffle() has changed between versions). Returns the next state, never 0.
function next_random(int $state): int
{
    $x = $state & 0xFFFFFFFF;
    if ($x === 0) {
        $x = 0x9E3779B9;
    }
    $x ^= ($x << 13) & 0xFFFFFFFF;
    $x ^= $x >> 17;
    $x ^= ($x << 5) & 0xFFFFFFFF;
    return $x & 0xFFFFFFFF;
}

// Fisher-Yates with next_random. The seed is 1 to 2^32-1 (the API takes it from random_int).
function shuffle_cards(array $cards, int $seed): array
{
    $cards = array_values($cards);
    $state = $seed;
    for ($i = count($cards) - 1; $i > 0; $i--) {
        $state = next_random($state);
        $j = $state % ($i + 1);
        $swap = $cards[$i];
        $cards[$i] = $cards[$j];
        $cards[$j] = $swap;
    }
    return $cards;
}

// A new round: shuffle, 10 cards to each player in seat order, one card starts the discards, the rest is the deck.
// $first plays first (the player whose turn it was in the last round); the first seat when null.
function deal(array $players, int $seed, ?string $first = null): array
{
    $players = array_values($players);
    $size = deck_size(count($players));
    foreach ($players as $uid) {
        if (!is_string($uid) || $uid === '') {
            throw new RuleError('bad_player', 'Player ids are non-empty strings.');
        }
    }
    if (count(array_unique($players)) !== count($players)) {
        throw new RuleError('bad_player', 'A player can sit only once.');
    }
    if ($first !== null && !in_array($first, $players, true)) {
        throw new RuleError('bad_player', 'The first player must be in the round.');
    }
    $cards = shuffle_cards(range(1, $size), $seed);
    $racks = [];
    foreach ($players as $uid) {
        $racks[$uid] = array_splice($cards, 0, RACK_SIZE);
    }
    $discards = array_splice($cards, 0, 1);
    return [
        'players' => $players,
        'seed' => $seed,
        'status' => 'playing',
        'turn' => $first ?? $players[0],
        'deck' => $cards,
        'discards' => $discards,
        'drawn' => null,
        'racks' => $racks,
        'move_no' => 0,
        'winner' => null,
    ];
}

// The player after $uid in seat order.
function next_player(array $round, string $uid): string
{
    $players = $round['players'];
    $index = array_search($uid, $players, true);
    if ($index === false) {
        throw new RuleError('not_in_round');
    }
    return $players[($index + 1) % count($players)];
}

// Applies one move by $uid and returns [the new round, the move record for the moves table].
//   ['type' => 'draw']                                  top of the deck (the oldest discard in rounds saved before the
//                                                       deck was turned over, see turn_pile_over)
//   ['type' => 'swap', 'source' => 'drawn', 'slot' => n]    the drawn card into the rack, the rack card to the discards
//   ['type' => 'swap', 'source' => 'discard', 'slot' => n]  the top discard into the rack (only before drawing)
//   ['type' => 'discard']                               the drawn card to the discards
// A swap or a discard ends the turn. A swap that completes a winning rack ends the round in the same move.
function apply_move(array $round, string $uid, array $move): array
{
    if ($round['status'] !== 'playing') {
        throw new RuleError('round_over');
    }
    if (!isset($round['racks'][$uid])) {
        throw new RuleError('not_in_round');
    }
    if ($round['turn'] !== $uid) {
        throw new RuleError('not_your_turn');
    }
    $type = $move['type'] ?? null;
    $record = ['uid' => $uid, 'type' => $type, 'source' => null, 'slot' => null, 'card_in' => null, 'card_out' => null];

    if ($type === 'draw') {
        if ($round['drawn'] !== null) {
            throw new RuleError('already_drawn');
        }
        if ($round['deck']) {
            $round['drawn'] = array_shift($round['deck']);
            $record['source'] = 'deck';
        } elseif ($round['discards']) {
            // Only in rounds saved before turn_pile_over: the oldest discard (game-rules.md).
            $round['drawn'] = array_pop($round['discards']);
            $record['source'] = 'bottom';
        } else {
            throw new RuleError('nothing_to_draw');
        }
        $record['card_in'] = $round['drawn'];
    } elseif ($type === 'swap') {
        $slot = $move['slot'] ?? null;
        if (!is_int($slot) || $slot < 0 || $slot >= RACK_SIZE) {
            throw new RuleError('bad_slot');
        }
        $source = $move['source'] ?? null;
        if ($source === 'drawn') {
            if ($round['drawn'] === null) {
                throw new RuleError('nothing_drawn');
            }
            $card = $round['drawn'];
            $round['drawn'] = null;
        } elseif ($source === 'discard') {
            if ($round['drawn'] !== null) {
                throw new RuleError('already_drawn', 'Place or discard the drawn card first.');
            }
            if (!$round['discards']) {
                throw new RuleError('no_discard');
            }
            $card = array_shift($round['discards']);
        } else {
            throw new RuleError('bad_move');
        }
        $out = $round['racks'][$uid][$slot];
        $round['racks'][$uid][$slot] = $card;
        array_unshift($round['discards'], $out);
        $record['source'] = $source;
        $record['slot'] = $slot;
        $record['card_in'] = $card;
        $record['card_out'] = $out;
        if (score($round['racks'][$uid], count($round['players'])) > WIN_ABOVE) {
            $round['status'] = 'won';
            $round['winner'] = $uid;
        }
    } elseif ($type === 'discard') {
        if ($round['drawn'] === null) {
            throw new RuleError('nothing_drawn');
        }
        $record['card_out'] = $round['drawn'];
        array_unshift($round['discards'], $round['drawn']);
        $round['drawn'] = null;
    } else {
        throw new RuleError('bad_move');
    }

    if ($round['status'] === 'won') {
        $round['turn'] = null;
    } elseif ($type !== 'draw') {
        $round['turn'] = next_player($round, $uid);
        $round = turn_pile_over($round);
    }
    $round['move_no']++;
    $record['move_no'] = $round['move_no'];
    return [$round, $record];
}

// When a turn ends with the deck empty, the discards under the top card are turned over into a new deck, not
// shuffled: the oldest discard is drawn first (game-rules.md). The top card stays as the discard pile.
function turn_pile_over(array $round): array
{
    if (!$round['deck'] && count($round['discards']) > 1) {
        $round['deck'] = array_reverse(array_slice($round['discards'], 1));
        $round['discards'] = [$round['discards'][0]];
    }
    return $round;
}

// Stops a round without a winner (the organizer's "end round"). A drawn card goes back on the discards.
function end_round(array $round): array
{
    if ($round['status'] !== 'playing') {
        throw new RuleError('round_over');
    }
    if ($round['drawn'] !== null) {
        array_unshift($round['discards'], $round['drawn']);
        $round['drawn'] = null;
    }
    $round['status'] = 'ended';
    $round['turn'] = null;
    return $round;
}

// A rack's score (game-rules.md): 5 per card from the left while each is higher than the one before; a bonus only
// for a full ordered rack, by its longest run of consecutive numbers. Same results as the 2023 PHP score().
function score(array $cards, int $players): int
{
    $last = -1;
    $ordered = 0;
    $longest = 1;
    $run = 1;
    foreach ($cards as $card) {
        if ($card < $last) {
            break;
        }
        if ($card === $last + 1) {
            $run++;
        } else {
            if ($run > $longest) {
                $longest = $run;
            }
            $run = 1;
        }
        if ($run > $longest) {
            $longest = $run;
        }
        $last = $card;
        $ordered++;
    }
    $points = $ordered * 5;
    if ($ordered !== RACK_SIZE) {
        return $points;
    }
    if ($players === 2) {
        // Bonus only for a run of 3 or more: 25, doubling with each extra card.
        return $points + ($longest > 2 ? 25 * 2 ** ($longest - 3) : 0);
    }
    // 25 for the full rack, plus 25 * 2^(run - 2) for a run of 3 or more.
    return $points + 25 * (($longest > 2 ? 2 ** ($longest - 2) : 0) + 1);
}

// Every player's score for the round's racks, in seat order.
function round_scores(array $round): array
{
    $count = count($round['players']);
    $scores = [];
    foreach ($round['players'] as $uid) {
        $scores[$uid] = score($round['racks'][$uid], $count);
    }
    return $scores;
}

// The match winner: the highest total at or above the target; on a tie the earlier seat ($totals in seat order).
function match_winner(array $totals, int $target): ?string
{
    $winner = null;
    $best = -1;
    foreach ($totals as $uid => $total) {
        if ($total >= $target && $total > $best) {
            $winner = (string) $uid;
            $best = $total;
        }
    }
    return $winner;
}
