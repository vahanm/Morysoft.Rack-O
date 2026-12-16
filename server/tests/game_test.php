<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

use Rungly\Rules\RuleError;

// A room organized by ann with bob (and more) joined; returns its code.
function room_with(array $others, array $settings = []): string
{
    $state = create_room('ann', $settings + ['name' => 'Friday']);
    $code = $state['table']['room']['code'];
    foreach ($others as $uid) {
        join_room($uid, ['code' => $code]);
    }
    return $code;
}

function round_row(string $code): array
{
    return one('SELECT r.* FROM rounds r JOIN rooms m ON m.current_round_id = r.id WHERE m.code = ?', [$code]);
}

// Puts chosen cards in a rack and on top of the discards (cards need not be unique in these tests).
function rig(string $code, string $uid, array $rack, array $discards): void
{
    $round = round_row($code);
    q('UPDATE round_hands SET cards = ? WHERE round_id = ? AND uid = ?', [json_encode($rack), (int) $round['id'], $uid]);
    q('UPDATE rounds SET discards = ? WHERE id = ?', [json_encode($discards), (int) $round['id']]);
}

function move(string $uid, string $code, array $move): array
{
    $moveNo = (int) round_row($code)['move_no'];
    return make_move($uid, ['code' => $code, 'move_no' => $moveNo] + $move);
}

function test_a_new_player_gets_a_default_name_and_can_change_it(): void
{
    fresh_db();
    $profile = profile('ann');
    assert_true(preg_match('/^Player \d{4}$/', $profile['name']) === 1, 'default name');
    assert_same(['uid' => 'ann', 'name' => 'Ann R.', 'emoji' => '🎲', 'notify' => ['turn' => true, 'round' => false, 'results' => false, 'joined' => false]], update_profile('ann', ['name' => "  Ann \n R. ", 'emoji' => '🎲']));
    assert_same(null, update_profile('ann', ['emoji' => ''])['emoji']);
    assert_api_error(400, 'bad_name', function () { update_profile('ann', ['name' => '   ']); });
    assert_api_error(400, 'bad_name', function () { update_profile('ann', ['name' => str_repeat('é', 41)]); });
    assert_api_error(400, 'bad_name', function () { update_profile('ann', ['name' => 42]); });
    assert_api_error(400, 'bad_emoji', function () { update_profile('ann', ['emoji' => 'a b']); });
    assert_same('Ann R.', profile('ann')['name'], 'a refused change keeps the old name');
}

function test_create_a_room(): void
{
    fresh_db();
    $state = create_room('ann', ['name' => 'Friday', 'max_players' => 3, 'show_racks' => true]);
    $room = $state['table']['room'];
    assert_true(preg_match('/^[0-9A-HJKMNP-TV-Z]{12}$/', $room['code']) === 1, 'code ' . $room['code']);
    assert_same('Friday', $room['name']);
    assert_same('ann', $room['organizer']);
    assert_same(3, $room['max_players']);
    assert_same(500, $room['target_score']);
    assert_same(['show_deck' => false, 'show_drawn' => false, 'show_discards' => false, 'show_racks' => true, 'show_scores' => false], $room['settings']);
    assert_same([['uid' => 'ann', 'seat' => 0]], array_map(function ($s) { return ['uid' => $s['uid'], 'seat' => $s['seat']]; }, $state['table']['seats']));
    assert_same(null, $state['table']['round']);
    assert_same(null, $state['hand']);
    assert_api_error(400, 'bad_request', function () { create_room('ann', ['max_players' => 5]); });
    assert_api_error(400, 'bad_request', function () { create_room('ann', ['show_racks' => 'yes']); });
}

function test_join_a_room(): void
{
    fresh_db();
    $code = room_with(['bob'], ['max_players' => 2]);
    $seats = room_state((int) find_room($code)['id'], 'bob')['table']['seats'];
    assert_same(['ann', 'bob'], array_column($seats, 'uid'));
    join_room('bob', ['code' => strtolower($code)]);
    assert_same(2, count(active_members((int) find_room($code)['id'])), 'joining again changes nothing');
    assert_api_error(409, 'room_full', function () use ($code) { join_room('cat', ['code' => $code]); });
    assert_api_error(404, 'room_not_found', function () { join_room('cat', ['code' => 'ZZZZZZZZZZZZ']); });
    assert_api_error(404, 'room_not_found', function () { join_room('cat', ['code' => 'bad']); });
}

function test_only_the_organizer_deals_a_match_and_needs_two_players(): void
{
    fresh_db();
    $code = room_with([]);
    assert_api_error(409, 'not_enough_players', function () use ($code) { start_round('ann', ['code' => $code]); });
    join_room('bob', ['code' => $code]);
    assert_api_error(403, 'not_organizer', function () use ($code) { start_round('bob', ['code' => $code]); });
    assert_api_error(404, 'room_not_found', function () use ($code) { start_round('cat', ['code' => $code]); });
    start_round('ann', ['code' => $code]);
    assert_api_error(409, 'round_in_play', function () use ($code) { start_round('ann', ['code' => $code]); });
    assert_api_error(409, 'round_in_play', function () use ($code) { leave_room('bob', ['code' => $code]); });
}

function test_a_one_round_match_ends_after_its_round(): void
{
    fresh_db();
    $code = room_with(['bob'], ['target_score' => 0]);
    assert_api_error(400, 'bad_request', function () { create_room('ann', ['target_score' => 50]); });
    start_round('ann', ['code' => $code]);
    rig($code, 'ann', [10, 11, 12, 1, 30, 32, 34, 36, 38, 39], [13]);
    $state = move('ann', $code, ['type' => 'swap', 'source' => 'discard', 'slot' => 3]);
    assert_same('ann', $state['table']['match']['winner'], 'the round decides the match');
    assert_api_error(403, 'not_organizer', function () use ($code) { start_round('bob', ['code' => $code]); });
}

function test_any_player_deals_the_next_round(): void
{
    fresh_db();
    $code = room_with(['bob']);
    start_round('ann', ['code' => $code]);
    assert_api_error(409, 'round_in_play', function () use ($code) { start_round('bob', ['code' => $code]); });
    rig($code, 'ann', [10, 11, 12, 1, 30, 32, 34, 36, 38, 39], [13]);
    move('ann', $code, ['type' => 'swap', 'source' => 'discard', 'slot' => 3]);
    $state = start_round('bob', ['code' => $code]);
    assert_same(2, $state['table']['round']['number'], 'bob dealt round 2');
    assert_api_error(409, 'round_in_play', function () use ($code) { start_round('ann', ['code' => $code]); });
}
function test_a_player_who_joins_mid_round_plays_from_the_next_round(): void
{
    fresh_db();
    $code = room_with(['bob']);
    start_round('ann', ['code' => $code]);
    $state = join_room('cat', ['code' => $code]);
    assert_same(['ann', 'bob', 'cat'], array_column($state['table']['seats'], 'uid'), 'cat has a seat');
    assert_same(['ann', 'bob'], array_keys($state['table']['round']['players']), 'but no rack in this round');
    assert_same(null, $state['hand']);
    leave_room('cat', ['code' => $code]);
    join_room('cat', ['code' => $code]);
    rig($code, 'ann', [10, 11, 12, 1, 30, 32, 34, 36, 38, 39], [13]);
    $state = move('ann', $code, ['type' => 'swap', 'source' => 'discard', 'slot' => 3]);
    assert_same(['ann' => 1, 'bob' => 0], $state['table']['round']['turns'], 'turns per player');
    assert_same('bob', $state['table']['round']['next_first'], 'the player after the winner starts next');
    $state = start_round('ann', ['code' => $code]);
    assert_same(['ann', 'bob', 'cat'], array_keys($state['table']['round']['players']), 'cat plays the next round');
}

function test_a_dealt_round_hides_the_deck_and_other_racks(): void
{
    fresh_db();
    $code = room_with(['bob']);
    $state = start_round('ann', ['code' => $code]);
    $round = $state['table']['round'];
    assert_same(1, $round['number']);
    assert_same('ann', $round['turn'], 'the organizer starts the first round');
    assert_same(0, $round['move_no']);
    assert_same(19, $round['deck_count']);
    assert_same(40, $round['deck_size']);
    assert_true(!array_key_exists('deck', $round), 'no deck order');
    assert_true(!array_key_exists('rack', $round['players']['bob']), 'no rack of bob');
    assert_same(10, $round['players']['bob']['cards']);
    assert_same(10, count($state['hand']['cards']));
    $bobHand = room_state((int) find_room($code)['id'], 'bob')['hand'];
    assert_true($bobHand['cards'] !== $state['hand']['cards'], 'each player gets their own rack');
    $db = round_row($code);
    assert_same(json_decode(one('SELECT cards FROM round_hands WHERE round_id = ? AND uid = ?', [(int) $db['id'], 'ann'])['cards'], true), $state['hand']['cards']);
}

function test_moves_check_turn_and_move_number(): void
{
    fresh_db();
    $code = room_with(['bob']);
    start_round('ann', ['code' => $code]);
    $error = assert_api_error(409, 'stale_move', function () use ($code) {
        make_move('ann', ['code' => $code, 'move_no' => 3, 'type' => 'draw']);
    });
    assert_same(['move_no' => 0], $error->extra);
    assert_api_error(400, 'bad_request', function () use ($code) { make_move('ann', ['code' => $code, 'type' => 'draw']); });
    try {
        move('bob', $code, ['type' => 'draw']);
        throw new AssertionFailed('bob moved on ann\'s turn');
    } catch (RuleError $e) {
        assert_same('not_your_turn', $e->reason);
    }
    $state = move('ann', $code, ['type' => 'draw']);
    assert_same(1, $state['table']['round']['move_no']);
    assert_true(is_int($state['hand']['drawn']), 'ann sees her drawn card');
    $drawn = $state['hand']['drawn'];
    $state = move('ann', $code, ['type' => 'swap', 'source' => 'drawn', 'slot' => 3]);
    assert_same($drawn, $state['hand']['cards'][3]);
    assert_same('bob', $state['table']['round']['turn']);
    $moves = rows('SELECT move_no, uid, type, source, slot, card_in FROM moves ORDER BY move_no');
    assert_same(2, count($moves));
    assert_same(['draw', 'swap'], array_column($moves, 'type'));
    assert_same($drawn, (int) $moves[1]['card_in']);
    assert_same(['uid' => 'ann', 'type' => 'swap', 'source' => 'drawn'], $state['table']['round']['last_move'],
        'the table says what the last move was, without cards');
}

function test_the_drawn_card_is_hidden_unless_the_room_shows_it(): void
{
    fresh_db();
    $code = room_with(['bob'], ['show_drawn' => false]);
    start_round('ann', ['code' => $code]);
    move('ann', $code, ['type' => 'draw']);
    $bob = room_state((int) find_room($code)['id'], 'bob');
    assert_true(!array_key_exists('drawn', $bob['table']['round']), 'no drawn card in the table');
    assert_same(true, $bob['table']['round']['has_drawn']);
    assert_same(null, $bob['hand']['drawn'], 'bob does not get ann\'s card');
}

function test_a_win_scores_the_round_and_shows_every_rack(): void
{
    fresh_db();
    $code = room_with(['bob']);
    start_round('ann', ['code' => $code]);
    rig($code, 'ann', [10, 11, 12, 1, 30, 32, 34, 36, 38, 39], [13]);
    $state = move('ann', $code, ['type' => 'swap', 'source' => 'discard', 'slot' => 3]);
    $round = $state['table']['round'];
    assert_same('won', $round['status']);
    assert_same('ann', $round['winner']);
    assert_same(null, $round['turn']);
    assert_same(100, $round['players']['ann']['score'], '2 players, run 4');
    assert_true(isset($round['players']['bob']['rack']), 'racks shown after the round');
    assert_same(100, $state['table']['seats'][0]['total']);
    $scores = rows('SELECT uid, score FROM round_hands ORDER BY seat');
    assert_same(100, (int) $scores[0]['score']);
    assert_true($scores[1]['score'] !== null, 'bob scored too');
    assert_api_error(409, 'no_round', function () use ($code) { make_move('bob', ['code' => $code, 'move_no' => 1, 'type' => 'draw']); });
}

function test_the_match_ends_at_the_target_and_the_next_round_starts_after_the_winner(): void
{
    fresh_db();
    $code = room_with(['bob', 'cat'], ['target_score' => 100]);
    start_round('ann', ['code' => $code]);
    move('ann', $code, ['type' => 'draw']);
    move('ann', $code, ['type' => 'discard']);
    rig($code, 'bob', [10, 11, 12, 1, 30, 32, 34, 36, 38, 39], [13]);
    $state = move('bob', $code, ['type' => 'swap', 'source' => 'discard', 'slot' => 3]);
    assert_same(175, $state['table']['round']['players']['bob']['score'], '3 players, run 4');
    assert_same(['number' => 1, 'winner' => 'bob'], $state['table']['match']);
    $state = start_round('ann', ['code' => $code]);
    assert_same('cat', $state['table']['round']['turn'], 'the player after the winner starts');
    assert_same(['number' => 2, 'winner' => null], $state['table']['match'], 'a new match');
    assert_same(0, $state['table']['seats'][1]['total'], 'totals start again');
    $history = room_detail('cat', ['code' => $code])['history'];
    assert_same(2, count($history['matches']));
    assert_same('bob', $history['matches'][0]['winner']);
    assert_same(175, $history['matches'][0]['totals']['bob']);
}

function test_the_organizer_can_stop_a_round(): void
{
    fresh_db();
    $code = room_with(['bob']);
    start_round('ann', ['code' => $code]);
    move('ann', $code, ['type' => 'draw']);
    assert_api_error(403, 'not_organizer', function () use ($code) { stop_round('bob', ['code' => $code]); });
    $state = stop_round('ann', ['code' => $code]);
    assert_same('ended', $state['table']['round']['status']);
    assert_same(null, $state['table']['round']['winner']);
    assert_same(false, $state['table']['round']['has_drawn'], 'the drawn card went back');
    assert_same(2, count(rows('SELECT score FROM round_hands WHERE score IS NOT NULL')));
    $state = start_round('ann', ['code' => $code]);
    assert_same('bob', $state['table']['round']['turn'], 'after the first player of a round without a winner');
    assert_same(2, $state['table']['round']['number']);
}

function test_leaving_passes_the_organizer_role_and_the_last_one_closes_the_room(): void
{
    fresh_db();
    $code = room_with(['bob']);
    leave_room('ann', ['code' => $code]);
    $room = find_room($code);
    assert_same('bob', $room['organizer_uid']);
    assert_same([], my_rooms('ann')['rooms']);
    assert_same(['bob'], array_column(active_members((int) $room['id']), 'uid'));
    join_room('ann', ['code' => $code]);
    assert_same(['ann', 'bob'], array_column(active_members((int) $room['id']), 'uid'), 'her old seat back');
    assert_same('bob', find_room($code)['organizer_uid'], 'the organizer stays bob');
    leave_room('ann', ['code' => $code]);
    leave_room('bob', ['code' => $code]);
    assert_true(find_room($code)['closed_at'] !== null, 'closed');
    assert_api_error(409, 'room_closed', function () use ($code) { join_room('cat', ['code' => $code]); });
    assert_same(['players', 'matches'], array_keys(room_detail('ann', ['code' => $code])['history']),
        'past members still read the history');
}

function test_my_rooms_shows_status_and_my_turn(): void
{
    fresh_db();
    $code = room_with(['bob']);
    $other = create_room('bob', ['name' => 'Bob only'])['table']['room']['code'];
    $rooms = my_rooms('bob')['rooms'];
    assert_same([$other, $code], array_column($rooms, 'code'), 'newest first');
    assert_same('lobby', $rooms[1]['status']);
    start_round('ann', ['code' => $code]);
    $ann = my_rooms('ann')['rooms'][0];
    assert_same(['playing', true, true], [$ann['status'], $ann['my_turn'], $ann['organizer']]);
    assert_same(false, my_rooms('bob')['rooms'][1]['my_turn']);
    assert_api_error(404, 'room_not_found', function () use ($other) { room_detail('ann', ['code' => $other]); });
}

function test_changes_are_published_with_one_hand_per_player(): void
{
    fresh_db();
    $sent = [];
    $code = room_with(['bob']);
    live_writer(function (array $data, array $table, array $hands) use (&$sent): void {
        $sent[] = ['table' => $table, 'hands' => $hands];
    });
    start_round('ann', ['code' => $code]);
    move('ann', $code, ['type' => 'draw']);
    assert_same(2, count($sent));
    $last = $sent[1];
    assert_same(['ann', 'bob'], array_keys($last['hands']));
    assert_true(is_int($last['hands']['ann']['drawn']), 'ann\'s hand has her drawn card');
    assert_same(null, $last['hands']['bob']['drawn']);
    assert_true(!array_key_exists('deck', $last['table']['round']), 'the deck is never published');
    assert_same(1, (int) round_row($code)['live_move_no']);
    update_profile('bob', ['name' => 'Bobby']);
    assert_same('Bobby', $sent[2]['table']['seats'][1]['name']);
    live_writer(null, true);
}
