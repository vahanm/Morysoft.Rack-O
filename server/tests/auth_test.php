<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

function auth_keys(): array
{
    return ['test-kid' => test_key()['public']];
}

function assert_token_refused(string $token, string $what): void
{
    try {
        verify_id_token($token, auth_keys(), 'rungly-test', time());
    } catch (AuthError $e) {
        return;
    }
    throw new AssertionFailed("accepted: $what");
}

function test_a_valid_token_gives_its_uid(): void
{
    assert_same('ann-uid', verify_id_token(make_token('ann-uid'), auth_keys(), 'rungly-test', time()));
}

function test_tokens_that_are_refused(): void
{
    $now = time();
    assert_token_refused('', 'empty');
    assert_token_refused('a.b', 'two parts');
    assert_token_refused(make_token('ann', [], 'other-kid'), 'unknown key id');
    assert_token_refused(make_token('ann', [], 'test-kid', 'stranger'), 'signed with another key');
    assert_token_refused(make_token('ann', ['aud' => 'another-project']), 'another project');
    assert_token_refused(make_token('ann', ['iss' => 'https://example.com/rungly-test']), 'another issuer');
    assert_token_refused(make_token('ann', ['exp' => $now - 120]), 'expired');
    assert_token_refused(make_token('ann', ['iat' => $now + 600]), 'issued in the future');
    assert_token_refused(make_token('ann', ['auth_time' => $now + 600]), 'signed in in the future');
    assert_token_refused(make_token(''), 'no uid');
    assert_token_refused(make_token(str_repeat('x', 129)), 'uid too long');
    $token = make_token('ann');
    [$header, $payload, $signature] = explode('.', $token);
    $forged = rtrim(strtr(base64_encode(json_encode(['sub' => 'bob', 'aud' => 'rungly-test',
        'iss' => 'https://securetoken.google.com/rungly-test', 'exp' => $now + 3600, 'iat' => $now, 'auth_time' => $now])), '+/', '-_'), '=');
    assert_token_refused("$header.$forged.$signature", 'payload changed after signing');
    $none = rtrim(strtr(base64_encode(json_encode(['alg' => 'none', 'kid' => 'test-kid'])), '+/', '-_'), '=');
    assert_token_refused("$none.$payload.", 'alg none');
}

function test_a_little_clock_difference_is_allowed(): void
{
    $now = time();
    assert_same('ann', verify_id_token(make_token('ann', ['exp' => $now - 30, 'iat' => $now + 30]), auth_keys(), 'rungly-test', $now));
}
