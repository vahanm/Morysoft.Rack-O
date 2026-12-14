<?php
declare(strict_types=1);

require_once __DIR__ . '/../api/private/rules.php';

use Rungly\Rules\RuleError;
use function Rungly\Rules\apply_move;
use function Rungly\Rules\deal;
use function Rungly\Rules\deck_size;
use function Rungly\Rules\end_round;
use function Rungly\Rules\match_winner;
use function Rungly\Rules\next_random;
use function Rungly\Rules\round_scores;
use function Rungly\Rules\score;
use function Rungly\Rules\shuffle_cards;

// A full ordered rack: a run of $run from 10, then spaced cards (no more runs).
function ordered_rack(int $run): array
{
    $cards = [];
    for ($i = 0; $i < $run; $i++) {
        $cards[] = 10 + $i;
    }
    for ($card = 30; count($cards) < 10; $card += 2) {
        $cards[] = $card;
    }
    return $cards;
}

// A playing round with chosen racks and piles (seat order = the order of $racks).
function round_with(array $racks, array $deck, array $discards, ?string $turn = null): array
{
    $players = array_keys($racks);
    return [
        'players' => $players,
        'seed' => 1,
        'status' => 'playing',
        'turn' => $turn ?? $players[0],
        'deck' => $deck,
        'discards' => $discards,
        'drawn' => null,
        'racks' => $racks,
        'move_no' => 0,
        'winner' => null,
    ];
}

// Every card of the round, wherever it is.
function all_cards(array $round): array
{
    $cards = array_merge($round['deck'], $round['discards']);
    foreach ($round['racks'] as $rack) {
        $cards = array_merge($cards, $rack);
    }
    if ($round['drawn'] !== null) {
        $cards[] = $round['drawn'];
    }
    sort($cards);
    return $cards;
}

// ---- Scoring (same numbers as src/utils/scoring.js and the 2023 PHP score()) ----

function test_score_two_players_full_racks(): void
{
    $expected = [1 => 50, 3 => 75, 4 => 100, 5 => 150, 6 => 250];
    foreach ($expected as $run => $points) {
        $rack = $run === 1 ? [1, 3, 5, 7, 9, 11, 13, 15, 17, 19] : ordered_rack($run);
        assert_same($points, score($rack, 2), "2 players, run $run");
    }
}

function test_score_three_and_four_players_full_racks(): void
{
    $expected = [1 => 75, 3 => 125, 4 => 175, 5 => 275, 6 => 475];
    foreach ([3, 4] as $players) {
        foreach ($expected as $run => $points) {
            $rack = $run === 1 ? [1, 3, 5, 7, 9, 11, 13, 15, 17, 19] : ordered_rack($run);
            assert_same($points, score($rack, $players), "$players players, run $run");
        }
    }
}

function test_score_counts_only_the_ordered_start(): void
{
    assert_same(10, score([5, 9, 3, 1, 2, 3, 4, 5, 6, 7], 2), 'two cards in order');
    assert_same(5, score([40, 1, 2, 3, 4, 5, 6, 7, 8, 9], 3), 'only the first card');
    assert_same(45, score([1, 2, 3, 4, 5, 6, 7, 8, 9, 0], 4), 'nine in order, no bonus');
}

// ---- Deck and deal ----

function test_deck_size_by_players(): void
{
    assert_same(40, deck_size(2));
    assert_same(50, deck_size(3));
    assert_same(60, deck_size(4));
    assert_refused('bad_player_count', function () { deck_size(1); });
    assert_refused('bad_player_count', function () { deck_size(5); });
}

function test_random_never_returns_zero_and_is_32_bit(): void
{
    $state = 0;
    for ($i = 0; $i < 10000; $i++) {
        $state = next_random($state);
        assert_true($state > 0 && $state <= 0xFFFFFFFF, "state $state in range");
    }
}

function test_shuffle_is_seeded_and_stable(): void
{
    $cards = range(1, 40);
    assert_same(shuffle_cards($cards, 12345), shuffle_cards($cards, 12345), 'same seed, same order');
    assert_true(shuffle_cards($cards, 12345) !== shuffle_cards($cards, 12346), 'another seed, another order');
    $shuffled = shuffle_cards($cards, 777);
    sort($shuffled);
    assert_same($cards, $shuffled, 'the same cards');
    // Pinned (checked against a separate JavaScript version on 2026-12-13): replays of stored rounds depend on this
    // order never changing.
    assert_same([14, 30, 9, 27, 28, 15, 1, 2, 5, 13], array_slice(shuffle_cards($cards, 1), 0, 10), 'pinned order for seed 1');
}

function test_deal_gives_ten_cards_each_one_discard_and_the_rest_as_deck(): void
{
    foreach ([2 => 40, 3 => 50, 4 => 60] as $count => $size) {
        $players = array_slice(['ann', 'bob', 'cat', 'dan'], 0, $count);
        $round = deal($players, 99);
        foreach ($players as $uid) {
            assert_same(10, count($round['racks'][$uid]), "$uid rack");
        }
        assert_same(1, count($round['discards']), 'one discard');
        assert_same($size - 10 * $count - 1, count($round['deck']), 'deck');
        assert_same(range(1, $size), all_cards($round), 'every card once');
        assert_same('ann', $round['turn'], 'first seat starts');
        assert_same('playing', $round['status']);
        assert_same(0, $round['move_no']);
    }
}

function test_deal_is_seeded_and_can_start_with_any_player(): void
{
    assert_same(deal(['ann', 'bob'], 5), deal(['ann', 'bob'], 5), 'same seed, same deal');
    assert_same('bob', deal(['ann', 'bob'], 5, 'bob')['turn']);
    assert_refused('bad_player', function () { deal(['ann', 'ann'], 5); });
    assert_refused('bad_player', function () { deal(['ann', ''], 5); });
    assert_refused('bad_player', function () { deal(['ann', 'bob'], 5, 'zed'); });
    assert_refused('bad_player_count', function () { deal(['ann'], 5); });
}

// ---- Moves ----

function test_take_the_top_discard(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [1, 2, 3], [40, 39]);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 0]);
    assert_same(40, $round['racks']['ann'][0], 'discard into the rack');
    assert_same([11, 39], $round['discards'], 'rack card on top');
    assert_same('bob', $round['turn'], 'turn passes');
    assert_same(1, $round['move_no']);
    assert_same(['uid' => 'ann', 'type' => 'swap', 'source' => 'discard', 'slot' => 0, 'card_in' => 40, 'card_out' => 11, 'move_no' => 1], $record);
}

function test_draw_then_place_the_drawn_card(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [1, 2, 3], [40]);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'draw']);
    assert_same(1, $round['drawn'], 'top of the deck');
    assert_same([2, 3], $round['deck']);
    assert_same('ann', $round['turn'], 'still her turn');
    assert_same('deck', $record['source']);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'swap', 'source' => 'drawn', 'slot' => 9]);
    assert_same(1, $round['racks']['ann'][9]);
    assert_same([20, 40], $round['discards']);
    assert_same(null, $round['drawn']);
    assert_same('bob', $round['turn']);
    assert_same(2, $record['move_no']);
}

function test_draw_then_discard(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [1, 2], [40]);
    [$round] = apply_move($round, 'ann', ['type' => 'draw']);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'discard']);
    assert_same([1, 40], $round['discards']);
    assert_same(range(11, 20), $round['racks']['ann'], 'rack unchanged');
    assert_same(1, $record['card_out']);
    assert_same('bob', $round['turn']);
}

function test_empty_deck_draws_the_oldest_discard(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [], [40, 39, 38]);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'draw']);
    assert_same(38, $round['drawn']);
    assert_same([40, 39], $round['discards']);
    assert_same('bottom', $record['source']);
}

function test_an_empty_deck_is_refilled_from_the_discards_when_the_turn_ends(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [5], [40, 39, 38]);
    [$round] = apply_move($round, 'ann', ['type' => 'draw']);
    assert_same([], $round['deck'], 'the last card is drawn; the turn is not over yet');
    [$round] = apply_move($round, 'ann', ['type' => 'discard']);
    assert_same([5], $round['discards'], 'the top card stays');
    assert_same([38, 39, 40], $round['deck'], 'turned over, not shuffled: the oldest discard comes first');
    [$round, $record] = apply_move($round, 'bob', ['type' => 'draw']);
    assert_same(38, $round['drawn']);
    assert_same('deck', $record['source']);
}
function test_refused_moves(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [1, 2], [40]);
    assert_refused('not_your_turn', function () use ($round) { apply_move($round, 'bob', ['type' => 'draw']); });
    assert_refused('not_in_round', function () use ($round) { apply_move($round, 'zed', ['type' => 'draw']); });
    assert_refused('nothing_drawn', function () use ($round) { apply_move($round, 'ann', ['type' => 'discard']); });
    assert_refused('nothing_drawn', function () use ($round) { apply_move($round, 'ann', ['type' => 'swap', 'source' => 'drawn', 'slot' => 0]); });
    assert_refused('bad_slot', function () use ($round) { apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 10]); });
    assert_refused('bad_slot', function () use ($round) { apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => '1']); });
    assert_refused('bad_move', function () use ($round) { apply_move($round, 'ann', ['type' => 'swap', 'source' => 'deck', 'slot' => 1]); });
    assert_refused('bad_move', function () use ($round) { apply_move($round, 'ann', ['type' => 'pass']); });
    [$drawn] = apply_move($round, 'ann', ['type' => 'draw']);
    assert_refused('already_drawn', function () use ($drawn) { apply_move($drawn, 'ann', ['type' => 'draw']); });
    assert_refused('already_drawn', function () use ($drawn) { apply_move($drawn, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 0]); });
    $bare = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [], []);
    assert_refused('nothing_to_draw', function () use ($bare) { apply_move($bare, 'ann', ['type' => 'draw']); });
    assert_refused('no_discard', function () use ($bare) { apply_move($bare, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 0]); });
}

function test_turn_goes_round_the_seats(): void
{
    $round = round_with(['ann' => range(1, 10), 'bob' => range(11, 20), 'cat' => range(21, 30)], range(31, 49), [50]);
    $turns = [];
    for ($i = 0; $i < 4; $i++) {
        $turns[] = $round['turn'];
        [$round] = apply_move($round, $round['turn'], ['type' => 'draw']);
        [$round] = apply_move($round, $round['turn'], ['type' => 'discard']);
    }
    assert_same(['ann', 'bob', 'cat', 'ann'], $turns);
}

// ---- Winning ----

function test_the_winning_swap_ends_the_round_in_the_same_move(): void
{
    // Ann needs 14 in slot 4 for 10-13,14 + spaced cards: a full rack with a run of 5.
    $rack = [10, 11, 12, 13, 1, 30, 32, 34, 36, 38];
    $round = round_with(['ann' => $rack, 'bob' => [2, 3, 4, 5, 6, 7, 8, 9, 15, 16], 'cat' => [17, 18, 19, 20, 21, 22, 23, 24, 25, 26]], [27], [14]);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 4]);
    assert_same('won', $round['status']);
    assert_same('ann', $round['winner']);
    assert_same(null, $round['turn']);
    assert_same(1, $record['move_no']);
    assert_same(275, round_scores($round)['ann'], '3 players, run 5');
    assert_refused('round_over', function () use ($round) { apply_move($round, 'bob', ['type' => 'draw']); });
}

function test_two_players_need_a_run_of_three_to_win(): void
{
    $round = round_with(['ann' => [1, 3, 5, 7, 9, 11, 13, 15, 17, 40], 'bob' => range(21, 30)], [2], [19]);
    [$round] = apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 9]);
    assert_same(50, score($round['racks']['ann'], 2), 'full rack, no run');
    assert_same('playing', $round['status'], 'no win without a run of 3');
    $round = round_with(['ann' => [1, 3, 5, 7, 9, 11, 13, 15, 16, 40], 'bob' => range(21, 30)], [2], [17]);
    [$round] = apply_move($round, 'ann', ['type' => 'swap', 'source' => 'discard', 'slot' => 9]);
    assert_same('won', $round['status'], 'run 15-16-17 wins');
}

function test_end_round_returns_the_drawn_card(): void
{
    $round = round_with(['ann' => range(11, 20), 'bob' => range(21, 30)], [1, 2], [40]);
    [$round] = apply_move($round, 'ann', ['type' => 'draw']);
    $round = end_round($round);
    assert_same('ended', $round['status']);
    assert_same(null, $round['turn']);
    assert_same(null, $round['drawn']);
    assert_same([1, 40], $round['discards']);
    assert_refused('round_over', function () use ($round) { end_round($round); });
}

function test_match_winner_needs_the_target_and_ties_go_to_the_earlier_seat(): void
{
    assert_same(null, match_winner(['ann' => 490, 'bob' => 120], 500));
    assert_same('bob', match_winner(['ann' => 505, 'bob' => 560], 500));
    assert_same('ann', match_winner(['ann' => 520, 'bob' => 520], 500));
    assert_same('7', match_winner(['7' => 600], 500), 'numeric-looking ids stay strings');
}

// ---- Long random games: the rules never lose or copy a card ----

function test_random_games_keep_every_card_once(): void
{
    foreach ([2, 3, 4] as $count) {
        for ($seed = 1; $seed <= 20; $seed++) {
            $players = array_slice(['ann', 'bob', 'cat', 'dan'], 0, $count);
            $round = deal($players, $seed * 7919);
            $all = all_cards($round);
            $pick = $seed;
            for ($i = 0; $i < 400 && $round['status'] === 'playing'; $i++) {
                $pick = next_random($pick);
                $uid = $round['turn'];
                if ($round['drawn'] !== null) {
                    $move = $pick % 3 === 0 ? ['type' => 'discard'] : ['type' => 'swap', 'source' => 'drawn', 'slot' => $pick % 10];
                } elseif ($pick % 2 === 0 && $round['discards']) {
                    $move = ['type' => 'swap', 'source' => 'discard', 'slot' => $pick % 10];
                } else {
                    $move = ['type' => 'draw'];
                }
                $before = $round['move_no'];
                [$round] = apply_move($round, $uid, $move);
                assert_same($before + 1, $round['move_no'], 'move number');
                assert_same($all, all_cards($round), "cards after move {$round['move_no']} ($count players, seed $seed)");
            }
        }
    }
}
