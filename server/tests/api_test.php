<?php
// Calls the real endpoints over HTTP: PHP's built-in server runs server/ with a temporary SQLite database, a config
// for the 'local' environment and the test run's signing key (helpers.php).
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

function api_server(): string
{
    static $base = null;
    if ($base !== null) {
        return $base;
    }
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'rungly-api-test-' . bin2hex(random_bytes(4));
    mkdir($dir);
    $config = [
        'environment' => 'local',
        'db' => ['dsn' => 'sqlite:' . $dir . DIRECTORY_SEPARATOR . 'api.sqlite'],
        'firebase_project' => 'rungly-test',
        'allowed_origins' => ['http://allowed.test'],
        'local_token_keys' => ['test-kid' => test_key()['public']],
    ];
    file_put_contents("$dir/config.php", '<?php return ' . var_export($config, true) . ';');
    $port = random_int(18000, 19999);
    // The child does not inherit run.php's -d flags; a duplicate extension line only warns where they are built in.
    $command = [PHP_BINARY, '-d', 'extension=pdo_sqlite', '-d', 'extension=openssl', '-S', "127.0.0.1:$port", '-t', dirname(__DIR__)];
    $env = getenv();
    $env['RUNGLY_CONFIG'] = "$dir/config.php";
    $log = "$dir/server.log";
    $process = proc_open($command, [0 => ['pipe', 'r'], 1 => ['file', $log, 'a'], 2 => ['file', $log, 'a']], $pipes, null, $env);
    if (!is_resource($process)) {
        throw new RuntimeException('Could not start the PHP server.');
    }
    register_shutdown_function(function () use ($process, $pipes, $dir): void {
        proc_terminate($process);
        foreach ($pipes as $pipe) {
            fclose($pipe);
        }
        proc_close($process);
        // Best effort: Windows may still hold the database file for a moment.
        for ($try = 0; $try < 20 && is_dir($dir); $try++) {
            array_map('unlink', glob("$dir/*") ?: []);
            @rmdir($dir);
            if (is_dir($dir)) {
                usleep(100000);
            }
        }
    });
    for ($i = 0; $i < 50; $i++) {
        $socket = @fsockopen('127.0.0.1', $port, $errno, $error, 0.2);
        if ($socket) {
            fclose($socket);
            return $base = "http://127.0.0.1:$port/api/v1/";
        }
        usleep(100000);
    }
    throw new RuntimeException('The PHP server did not start: ' . @file_get_contents($log));
}

// One request; returns [status, decoded JSON body, response headers].
function call(string $method, string $path, ?string $token = null, $body = null, array $headers = []): array
{
    if ($token !== null) {
        $headers[] = "Authorization: Bearer $token";
    }
    $content = null;
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        $content = is_string($body) ? $body : json_encode($body);
    }
    $context = stream_context_create(['http' => [
        'method' => $method,
        'header' => implode("\r\n", $headers),
        'content' => $content,
        'ignore_errors' => true,
        'timeout' => 10,
    ]]);
    $response = file_get_contents(api_server() . $path, false, $context);
    $status = (int) explode(' ', $http_response_header[0])[1];
    return [$status, json_decode((string) $response, true), $http_response_header];
}

function test_api_index_needs_no_login(): void
{
    [$status, $body] = call('GET', '');
    assert_same([200, ['api' => 'rungly', 'version' => 1]], [$status, $body]);
}

function test_api_refuses_calls_without_a_valid_token(): void
{
    assert_same([401, ['error' => 'unauthorized']], array_slice(call('GET', 'me.php'), 0, 2), 'no token');
    assert_same(401, call('GET', 'me.php', make_token('ann', [], 'test-kid', 'stranger'))[0], 'foreign key');
    assert_same(401, call('GET', 'me.php', make_token('ann', ['exp' => time() - 600]))[0], 'expired');
}

function test_api_plays_a_round(): void
{
    $ann = make_token('api-ann');
    $bob = make_token('api-bob');
    [$status, $me] = call('GET', 'me.php', $ann);
    assert_same(200, $status);
    assert_same('api-ann', $me['uid']);
    [$status, $state] = call('POST', 'room-create.php', $ann, ['name' => 'HTTP room']);
    assert_same(200, $status, 'create');
    $code = $state['table']['room']['code'];
    assert_same(200, call('POST', 'room-join.php', $bob, ['code' => $code])[0], 'join');
    [$status, $state] = call('POST', 'round-start.php', $ann, ['code' => $code]);
    assert_same(200, $status, 'deal');
    assert_same('api-ann', $state['table']['round']['turn']);
    [$status, $body] = call('POST', 'move.php', $ann, ['code' => $code, 'move_no' => 5, 'type' => 'draw']);
    assert_same([409, ['error' => 'stale_move', 'move_no' => 0]], [$status, $body], 'stale');
    [$status, $body] = call('POST', 'move.php', $bob, ['code' => $code, 'move_no' => 0, 'type' => 'draw']);
    assert_same([409, ['error' => 'not_your_turn']], [$status, $body], 'not his turn');
    [$status, $state] = call('POST', 'move.php', $ann, ['code' => $code, 'move_no' => 0, 'type' => 'draw']);
    assert_same(200, $status, 'draw');
    assert_true(is_int($state['hand']['drawn']), 'drawn card in the hand');
    [$status, $state] = call('GET', 'room.php?code=' . $code, $bob);
    assert_same(200, $status, 'room');
    assert_same(null, $state['hand']['drawn'], 'bob does not see ann\'s card in his hand');
    assert_same(1, count($state['history']['matches']));
    [$status, $rooms] = call('GET', 'rooms.php', $bob);
    assert_same([200, $code, 'playing'], [$status, $rooms['rooms'][0]['code'], $rooms['rooms'][0]['status']]);
    assert_same(404, call('GET', 'room.php?code=' . $code, make_token('api-cat'))[0], 'not a member');
}

function test_api_checks_method_body_and_origin(): void
{
    $ann = make_token('api-ann');
    assert_same(405, call('GET', 'room-create.php', $ann)[0], 'GET on a POST endpoint');
    assert_same([400, ['error' => 'bad_request']], array_slice(call('POST', 'room-create.php', $ann, '{not json'), 0, 2), 'broken JSON');
    [$status, , $headers] = call('OPTIONS', 'move.php', null, null, ['Origin: http://allowed.test']);
    assert_same(204, $status, 'preflight');
    assert_true(in_array('Access-Control-Allow-Origin: http://allowed.test', $headers, true), 'allowed origin echoed');
    [, , $headers] = call('OPTIONS', 'move.php', null, null, ['Origin: http://evil.test']);
    assert_true(!preg_grep('/^Access-Control-Allow-Origin/i', $headers), 'other origins get no CORS header');
}

function test_api_registers_push_tokens_and_the_notify_choice(): void
{
    $ann = make_token('api-push');
    assert_same([200, ['registered' => true]], array_slice(call('POST', 'push-register.php', $ann, ['token' => 'fcm-1', 'lang' => 'ru']), 0, 2));
    assert_same([400, ['error' => 'bad_request']], array_slice(call('POST', 'push-register.php', $ann, ['token' => 'not a token']), 0, 2));
    assert_same(200, call('POST', 'profile.php', $ann, ['notify' => ['results' => true]])[0]);
    assert_same(['turn' => true, 'round' => false, 'results' => true, 'joined' => false], call('GET', 'me.php', $ann)[1]['notify']);
    assert_same([200, ['registered' => false]], array_slice(call('POST', 'push-unregister.php', $ann, ['token' => 'fcm-1']), 0, 2));
}
