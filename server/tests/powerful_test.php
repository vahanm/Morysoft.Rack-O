<?php
// Powerful mode: Jokers, the shop and the powerups (docs/game-rules.md). Rules first, then the game service.
declare(strict_types=1);

require_once __DIR__ . '/../api/private/rules.php';
require_once __DIR__ . '/helpers.php';

use function Rungly\Rules\apply_move;
use function Rungly\Rules\clean_cart;
use function Rungly\Rules\deal;
use function Rungly\Rules\look;
use function Rungly\Rules\resolve_jokers;
use function Rungly\Rules\score;

// A Powerful round with chosen racks; every player has $powers.
function powerful_round(array $racks, array $deck, array $discards, array $powers): array
{
    $round = round_with($racks, $deck, $discards);
    foreach (array_keys($racks) as $uid) {
        $round['powers'][$uid] = clean_cart($powers);
        $round['moved'][$uid] = false;
    }
    $round['redrawn'] = false;
    return $round;
}

function test_a_joker_counts_as_the_number_that_fits_and_carries_a_chain(): void
{
    // 3 players: 19, 20, J, 22 is a chain of 4 in a full rack: 50 + 25 + 25 * 4 = 175.
    $rack = [3, 6, 11, 14, 15, 19, 20, 101, 22, 40];
    assert_same([3, 6, 11, 14, 15, 19, 20, 21, 22, 40], resolve_jokers($rack, 3));
    assert_same(175, score($rack, 3));
    // Two Jokers side by side.
    assert_same([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], resolve_jokers([1, 2, 101, 102, 5, 6, 7, 8, 9, 10], 2));
    // No number fits between 20 and 21: the rack is ordered only up to the Joker.
    assert_same(30, score([2, 5, 9, 14, 20, 102, 21, 30, 35, 40], 3));
    // Classic racks score as before.
    assert_same(75, score(ordered_rack(1), 3));
}

function test_a_powerful_deal_has_two_jokers_and_the_picks(): void
{
    $round = deal(['ann', 'bob'], 42, null, ['ann' => ['peek' => 1, 'take' => 2], 'bob' => []]);
    assert_same(array_merge(range(1, 40), [101, 102]), all_cards($round));
    assert_same(1, $round['powers']['ann']['peek']);
    assert_same(2, $round['powers']['ann']['take']);
    assert_same(0, $round['powers']['bob']['take']);
    assert_same(false, $round['moved']['ann']);
}

function test_the_cart_is_checked(): void
{
    assert_same(10, array_sum(array_map(function ($k, $n) { return $n * \Rungly\Rules\POWERS[$k]; },
        array_keys(clean_cart(['peek' => 1, 'shift' => 2])), clean_cart(['peek' => 1, 'shift' => 2]))));
    assert_refused('bad_cart', function () { clean_cart(['second' => 1, 'shift' => 2]); });
    assert_refused('bad_cart', function () { clean_cart(['peek' => 2]); });
    assert_refused('bad_cart', function () { clean_cart(['fly' => 1]); });
    assert_refused('bad_cart', function () { clean_cart(['take' => -1]); });
    assert_same(0, clean_cart(['look' => 2], true)['look'], 'no Look where racks show');
}

function test_second_draw_discards_the_drawn_card_and_draws_again_once_a_turn(): void
{
    $round = powerful_round(['ann' => range(1, 10), 'bob' => range(11, 20)], [30, 31, 32], [40], ['second' => 1]);
    [$round] = apply_move($round, 'ann', ['type' => 'draw']);
    [$round, $record] = apply_move($round, 'ann', ['type' => 'redraw']);
    assert_same(31, $round['drawn']);
    assert_same([30, 40], $round['discards']);
    assert_same('ann', $round['turn'], 'still my turn');
    assert_same(['redraw', 30, 31], [$record['type'], $record['card_out'], $record['card_in']]);
    assert_refused('no_power', function () use ($round) { apply_move($round, 'ann', ['type' => 'redraw']); });
    [$round] = apply_move($round, 'ann', ['type' => 'discard']);
    assert_same(false, $round['redrawn'], 'again next turn');
}

function test_shuffle_and_redeal_only_before_the_first_move(): void
{
    $round = powerful_round(['ann' => range(1, 10), 'bob' => range(11, 20)], range(21, 59, 2), [60], ['shuffle' => 1, 'redeal' => 1]);
    [$round] = apply_move($round, 'ann', ['type' => 'shuffle']);
    $mine = $round['racks']['ann'];
    sort($mine);
    assert_same(range(1, 10), $mine, 'the same cards');
    assert_same('ann', $round['turn'], 'not a turn');
    assert_refused('no_power', function () use ($round) { apply_move($round, 'ann', ['type' => 'shuffle']); });
    [$round] = apply_move($round, 'ann', ['type' => 'redeal']);
    assert_same(range(21, 39, 2), $round['racks']['ann']);
    assert_same(range(41, 59, 2), array_slice($round['deck'], 0, 10), 'the old rack goes under the deck');
    assert_same(20, count($round['deck']));
    $cards = all_cards($round);
    assert_same(array_merge(range(1, 20), range(21, 59, 2), [60]), $cards, 'every card once');
    [$round] = apply_move($round, 'ann', ['type' => 'draw']);
    [$round] = apply_move($round, 'ann', ['type' => 'discard']);
    [$round] = apply_move($round, 'bob', ['type' => 'draw']);
    [$round] = apply_move($round, 'bob', ['type' => 'discard']);
    assert_refused('already_moved', function () use ($round) { apply_move($round, 'ann', ['type' => 'redeal']); });
}

function test_shift_from_the_discards_and_take_end_the_turn(): void
{
    $round = powerful_round(['ann' => [10, 2, 4, 6, 8, 12, 14, 16, 18, 1], 'bob' => range(11, 20)], range(21, 30), [31, 32, 33],
        ['shift' => 1, 'pile' => 1, 'take' => 1]);
    [$round] = apply_move($round, 'ann', ['type' => 'shift', 'slot' => 0, 'slot2' => 9]);
    assert_same([1, 2, 4, 6, 8, 12, 14, 16, 18, 10], $round['racks']['ann']);
    assert_same('bob', $round['turn']);
    assert_same(0, $round['powers']['ann']['shift']);
    [$round] = apply_move($round, 'bob', ['type' => 'draw']);
    [$round] = apply_move($round, 'bob', ['type' => 'discard']);
    [$round] = apply_move($round, 'ann', ['type' => 'pile', 'index' => 2, 'slot' => 0]);
    assert_same(32, $round['racks']['ann'][0], 'the card under the top two');
    assert_same([1, 21, 31, 33], $round['discards']);
    [$round] = apply_move($round, 'bob', ['type' => 'draw']);
    [$round] = apply_move($round, 'bob', ['type' => 'discard']);
    [$round] = apply_move($round, 'ann', ['type' => 'take', 'target' => 'bob', 'slot' => 0, 'slot2' => 4]);
    assert_same(15, $round['racks']['ann'][0]);
    assert_same(32, $round['racks']['bob'][4]);
    assert_same('bob', $round['turn']);
    assert_refused('bad_move', function () {
        apply_move(round_with(['ann' => range(1, 10), 'bob' => range(11, 20)], [21], [22]), 'ann', ['type' => 'shift', 'slot' => 0, 'slot2' => 1]);
    });
}

function test_look_shows_the_other_racks_once(): void
{
    $round = powerful_round(['ann' => range(1, 10), 'bob' => range(11, 20)], [21], [22], ['look' => 1]);
    [$round, $racks] = look($round, 'ann');
    assert_same(['bob' => range(11, 20)], $racks);
    assert_same(0, $round['move_no'], 'not a move');
    assert_refused('no_power', function () use ($round) { look($round, 'ann'); });
}

function test_a_powerful_room_buys_the_picks_at_each_deal(): void
{
    fresh_db();
    $code = room_with(['bob'], ['mode' => 'powerful']);
    assert_same('powerful', room_detail('ann', ['code' => $code])['table']['room']['mode']);
    assert_same(['peek' => 1, 'second' => 0, 'shuffle' => 0, 'redeal' => 0, 'shift' => 0, 'pile' => 0, 'take' => 2, 'look' => 0],
        set_cart('ann', ['code' => $code, 'cart' => ['peek' => 1, 'take' => 2]])['cart']);
    assert_api_error(409, 'not_powerful', function () {
        $plain = create_room('cat', ['name' => 'Plain'])['table']['room']['code'];
        set_cart('cat', ['code' => $plain, 'cart' => []]);
    });
    $state = start_round('ann', ['code' => $code]);
    assert_same(2, $state['hand']['powers']['take']);
    assert_true(array_key_exists('peek', $state['hand']), 'Peek shows the deck top');
    assert_same(42, count(json_decode(round_row($code)['deck'], true)) + 21, 'two Jokers in the deck');
    rig($code, 'ann', range(1, 10), [30]);
    rig($code, 'bob', range(11, 20), [30]);
    $state = move('ann', $code, ['type' => 'take', 'target' => 'bob', 'slot' => 9, 'slot2' => 0]);
    assert_same(1, $state['hand']['powers']['take']);
    assert_same(11, $state['hand']['cards'][9]);
    assert_same(10, room_state((int) find_room($code)['id'], 'bob')['hand']['cards'][0], 'bob got my card');
    assert_same('won', $state['table']['round']['status'], '1 to 9 and 11: a chain of 9');
    assert_api_error(409, 'no_round', function () use ($code) { look_racks('ann', ['code' => $code]); });
    assert_same(2, room_detail('ann', ['code' => $code])['cart']['take'], 'the picks stay for the next round');
}
