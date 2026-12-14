<?php
// Firebase from PHP without the network: a fake transport answers Google and records every request.
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

final class FakeGoogle
{
    /** @var array */
    public $requests = [];
    /** @var int */
    public $databaseStatus = 200;
    /** @var int */
    public $deleteStatus = 200;
    /** @var array FCM answers by token: [status, body]; 200 for the others. */
    public $fcm = [];

    public function __invoke(string $method, string $url, array $headers, ?string $body): array
    {
        $this->requests[] = ['method' => $method, 'url' => $url, 'headers' => $headers, 'body' => $body];
        if (strpos($url, 'oauth2.googleapis.com') !== false) {
            return [200, json_encode(['access_token' => 'token-' . count($this->requests), 'expires_in' => 3600])];
        }
        if (strpos($url, 'fcm.googleapis.com') !== false) {
            $token = json_decode((string) $body, true)['message']['token'] ?? '';
            if (($this->fcm[$token] ?? null) === 'throw') {
                throw new RuntimeException('No answer from FCM');
            }
            return $this->fcm[$token] ?? [200, '{"name":"projects/rungly-test/messages/1"}'];
        }
        if (strpos($url, 'accounts:delete') !== false) {
            return [$this->deleteStatus, '{}'];
        }
        return [$this->databaseStatus, '{}'];
    }

    // The bodies of the Realtime Database updates, decoded.
    public function updates(): array
    {
        $updates = [];
        foreach ($this->requests as $request) {
            if ($request['method'] === 'PATCH') {
                $updates[] = json_decode($request['body'], true);
            }
        }
        return $updates;
    }

    public function count(string $part): int
    {
        return count(array_filter($this->requests, function (array $request) use ($part): bool {
            return strpos($request['url'], $part) !== false;
        }));
    }
}

// Firebase on, with a service account made from the test key, in a fresh temporary folder.
function fake_firebase(): FakeGoogle
{
    fresh_db();
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'rungly-fb-test-' . bin2hex(random_bytes(4));
    mkdir($dir);
    file_put_contents("$dir/service-account.json", json_encode([
        'type' => 'service_account',
        'client_email' => 'admin@rungly-test.iam.gserviceaccount.com',
        'private_key' => test_key()['private'],
        'token_uri' => 'https://oauth2.googleapis.com/token',
    ]));
    register_shutdown_function(function () use ($dir): void {
        array_map('unlink', glob("$dir/*") ?: []);
        @rmdir($dir);
    });
    firebase_settings(['project' => 'rungly-test', 'database_url' => 'https://db.test', 'service_account' => "$dir/service-account.json", 'cache_dir' => $dir]);
    $google = new FakeGoogle();
    firebase_transport($google);
    return $google;
}

function test_the_service_account_signs_in_once_and_keeps_the_token(): void
{
    $google = fake_firebase();
    $token = firebase_access_token();
    assert_same('token-1', $token);
    assert_same($token, firebase_access_token(), 'kept in memory');
    assert_same(1, $google->count('oauth2'));
    parse_str($google->requests[0]['body'], $form);
    assert_same('urn:ietf:params:oauth:grant-type:jwt-bearer', $form['grant_type']);
    [$header, $payload, $signature] = explode('.', $form['assertion']);
    assert_same(1, openssl_verify("$header.$payload", base64url_decode($signature), test_key()['public'], OPENSSL_ALGO_SHA256), 'signed with the account key');
    $claims = json_decode(base64url_decode($payload), true);
    assert_same('admin@rungly-test.iam.gserviceaccount.com', $claims['iss']);
    assert_same('https://oauth2.googleapis.com/token', $claims['aud']);
    assert_same(3600, $claims['exp'] - $claims['iat']);
    assert_true(strpos($claims['scope'], 'firebase.database') !== false && strpos($claims['scope'], 'identitytoolkit') !== false, 'scopes');
}

function test_every_change_sends_one_update_without_secrets(): void
{
    $google = fake_firebase();
    $code = create_room('ann', ['name' => 'Live'])['table']['room']['code'];
    join_room('bob', ['code' => $code]);
    start_round('ann', ['code' => $code]);
    $updates = $google->updates();
    assert_same(3, count($updates), 'create, join, deal');
    $deal = $updates[2];
    assert_same(['ann' => true, 'bob' => true], $deal["live/rooms/$code/members"]);
    assert_same(['ann', 'bob'], array_keys($deal["live/hands/$code"]));
    assert_same(10, count($deal["live/hands/$code"]['bob']['cards']));
    assert_true(strpos(json_encode($deal["live/rooms/$code/table"]), '"deck"') === false, 'no deck in the table');
    assert_true(!isset($deal["live/rooms/$code/table"]['round']['players']['bob']['rack']), 'no rack of bob in the table');
    $annEntry = $deal["live/users/ann/rooms/$code"];
    assert_same(['Live', 'playing', true, true, 2], [$annEntry['name'], $annEntry['status'], $annEntry['my_turn'], $annEntry['organizer'], $annEntry['players']]);
    assert_same(false, $deal["live/users/bob/rooms/$code"]['my_turn']);
    assert_same(1, (int) one('SELECT COUNT(*) AS n FROM rounds WHERE live_move_no = move_no')['n'], 'live_move_no up to date');
    assert_true(strpos($google->requests[1]['url'], 'https://db.test/.json?access_token=') === 0, 'PATCH on the root');
}

function test_a_failed_live_write_keeps_the_move_and_is_repaired_later(): void
{
    $google = fake_firebase();
    $code = create_room('ann', [])['table']['room']['code'];
    join_room('bob', ['code' => $code]);
    start_round('ann', ['code' => $code]);
    $google->databaseStatus = 500;
    $state = make_move('ann', ['code' => $code, 'move_no' => 0, 'type' => 'draw']);
    assert_same(1, $state['table']['round']['move_no'], 'the move stands');
    $round = one('SELECT move_no, live_move_no FROM rounds');
    assert_same([1, 0], [(int) $round['move_no'], (int) $round['live_move_no']], 'live is behind');
    $google->databaseStatus = 200;
    $before = count($google->updates());
    room_detail('bob', ['code' => $code]);
    assert_same($before + 1, count($google->updates()), 'opening the room sends it again');
    assert_same(1, (int) one('SELECT live_move_no FROM rounds')['live_move_no']);
    room_detail('bob', ['code' => $code]);
    assert_same($before + 1, count($google->updates()), 'nothing to repair the second time');
}

function test_leaving_removes_the_room_from_the_list_and_a_closed_room_from_live(): void
{
    $google = fake_firebase();
    $code = create_room('ann', [])['table']['room']['code'];
    join_room('bob', ['code' => $code]);
    leave_room('bob', ['code' => $code]);
    $update = array_slice($google->updates(), -1)[0];
    assert_true(array_key_exists("live/users/bob/rooms/$code", $update) && $update["live/users/bob/rooms/$code"] === null, 'bob\'s entry removed');
    assert_same(['ann' => true], $update["live/rooms/$code/members"]);
    leave_room('ann', ['code' => $code]);
    $update = array_slice($google->updates(), -1)[0];
    assert_same(["live/users/ann/rooms/$code", "live/users/bob/rooms/$code", "live/rooms/$code", "live/hands/$code"], array_keys($update));
    assert_same([null, null, null, null], array_values($update));
}

function test_deleting_an_account_keeps_the_history_and_deletes_the_login(): void
{
    $google = fake_firebase();
    update_profile('bob', ['name' => 'Bob']);
    $code = create_room('ann', ['target_score' => 100])['table']['room']['code'];
    join_room('bob', ['code' => $code]);
    start_round('ann', ['code' => $code]);
    assert_api_error(409, 'round_in_play', function () { delete_account('bob'); });
    stop_round('ann', ['code' => $code]);
    assert_same(['deleted' => true], delete_account('bob'));
    assert_same(null, one('SELECT uid FROM players WHERE uid = ?', ['bob']), 'profile gone');
    foreach (['room_players', 'round_hands'] as $table) {
        assert_same(0, (int) one("SELECT COUNT(*) AS n FROM $table WHERE uid = 'bob'")['n'], "no bob in $table");
    }
    $history = room_detail('ann', ['code' => $code])['history'];
    $placeholder = array_keys($history['players'])[1];
    assert_true(strpos($placeholder, 'deleted-') === 0, 'placeholder ' . $placeholder);
    assert_same(['name' => null, 'emoji' => null, 'left' => true, 'deleted' => true], $history['players'][$placeholder]);
    assert_true(array_key_exists($placeholder, $history['matches'][0]['rounds'][0]['scores']), 'his score stays in the round');
    $delete = array_values(array_filter($google->requests, function (array $r): bool { return strpos($r['url'], 'accounts:delete') !== false; }));
    assert_same(1, count($delete));
    assert_same('https://identitytoolkit.googleapis.com/v1/projects/rungly-test/accounts:delete', $delete[0]['url']);
    assert_same(['localId' => 'bob'], json_decode($delete[0]['body'], true));
    assert_true(in_array('Authorization: Bearer ' . firebase_access_token(), $delete[0]['headers'], true), 'with the access token');
    $forget = array_filter($google->updates(), function (array $u): bool { return array_key_exists('live/users/bob', $u); });
    assert_same(1, count($forget), 'his live room list removed');
}

function test_a_failed_login_deletion_is_reported_so_the_app_asks_again(): void
{
    $google = fake_firebase();
    $google->deleteStatus = 500;
    assert_api_error(502, 'login_not_deleted', function () { delete_account('ann'); });
    $google->deleteStatus = 200;
    ensure_player('ann');
    assert_same(['deleted' => true], delete_account('ann'), 'asking again works');
}

function test_the_database_rules_deny_by_default_and_only_open_reads(): void
{
    $rules = json_decode((string) file_get_contents(__DIR__ . '/../../database.rules.json'), true);
    assert_true(is_array($rules), 'valid JSON');
    assert_same(false, $rules['rules']['.read']);
    assert_same(false, $rules['rules']['.write']);
    assert_same(['rooms', 'hands', 'users'], array_keys(array_diff_key($rules['rules'], ['.read' => 0, '.write' => 0])['live']));
    $walk = function (array $node, string $path) use (&$walk): void {
        foreach ($node as $key => $value) {
            assert_true($key !== '.write' && $key !== '.validate', "no write rule at $path/$key");
            if ($key === '.read') {
                assert_true(strpos($value, 'auth != null') === 0, "read needs a login at $path");
            } elseif (is_array($value)) {
                $walk($value, "$path/$key");
            }
        }
    };
    $walk($rules['rules']['live'], 'live');
    assert_same(['database' => ['rules' => 'database.rules.json']], json_decode((string) file_get_contents(__DIR__ . '/../../firebase.database.json'), true));
    $hosting = json_decode((string) file_get_contents(__DIR__ . '/../../firebase.json'), true);
    assert_true(!isset($hosting['database']), 'the hosting deploy (firebase.json) never deploys the rules');
}

function test_a_root_puts_every_live_path_under_it(): void
{
    $google = fake_firebase();
    firebase_settings(firebase_settings() + ['root' => 'dev']);
    $code = create_room('ann', ['name' => 'Dev'])['table']['room']['code'];
    $update = $google->updates()[0];
    assert_true(count($update) > 0, 'an update was sent');
    foreach (array_keys($update) as $path) {
        assert_true(strpos($path, 'dev/live/') === 0, "under dev/: $path");
    }
    assert_true(array_key_exists("dev/live/rooms/$code/table", $update), 'the table');
}