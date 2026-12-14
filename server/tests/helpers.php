<?php
// Shared by the tests: a fresh database and Firebase-like ID tokens signed with a key made for the test run.
declare(strict_types=1);

require_once __DIR__ . '/../api/private/bootstrap.php';

// A fresh SQLite database in memory with the schema, Firebase off and no live writer or push sender (a local config.php with
// Firebase settings is never used by the tests).
function fresh_db(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    db($pdo);
    ensure_schema();
    firebase_settings([]);
    firebase_transport(null, true);
    live_writer(null, true);
    push_sender(null, true);
    return $pdo;
}

// An RSA key pair made once per run (never stored). PHP on Windows needs its openssl.cnf named explicitly.
function test_key(string $name = 'main'): array
{
    static $keys = [];
    if (!isset($keys[$name])) {
        $options = ['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA];
        $candidates = array_filter([getenv('OPENSSL_CONF') ?: null, dirname(PHP_BINARY) . '/extras/ssl/openssl.cnf']);
        foreach ($candidates as $file) {
            if (is_file($file)) {
                $options['config'] = $file;
                break;
            }
        }
        $key = openssl_pkey_new($options);
        if ($key === false) {
            throw new RuntimeException('Could not make a test key: ' . openssl_error_string());
        }
        openssl_pkey_export($key, $private, null, $options);
        $keys[$name] = ['private' => $private, 'public' => openssl_pkey_get_details($key)['key']];
    }
    return $keys[$name];
}

// A token shaped like a Firebase ID token for project rungly-test. $claims overrides the payload.
function make_token(string $uid, array $claims = [], string $kid = 'test-kid', string $key = 'main'): string
{
    $now = time();
    $payload = $claims + [
        'iss' => 'https://securetoken.google.com/rungly-test',
        'aud' => 'rungly-test',
        'auth_time' => $now - 60,
        'iat' => $now - 60,
        'exp' => $now + 3600,
        'sub' => $uid,
    ];
    $encode = function (array $part): string {
        return rtrim(strtr(base64_encode(json_encode($part)), '+/', '-_'), '=');
    };
    $data = $encode(['alg' => 'RS256', 'kid' => $kid, 'typ' => 'JWT']) . '.' . $encode($payload);
    openssl_sign($data, $signature, test_key($key)['private'], OPENSSL_ALGO_SHA256);
    return $data . '.' . rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
}

// Runs $action and checks that it fails with an API error ($status, $reason).
function assert_api_error(int $status, string $reason, callable $action): ApiError
{
    try {
        $action();
    } catch (ApiError $e) {
        assert_same([$status, $reason], [$e->status, $e->reason], 'API error');
        return $e;
    }
    throw new AssertionFailed("expected API error $status $reason, it succeeded");
}
