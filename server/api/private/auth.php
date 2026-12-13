<?php
// Firebase ID token check (docs/backend.md, API). The app sends "Authorization: Bearer {ID token}"; the token is a
// JWT signed by Google (RS256). The uid is its `sub`. PHP 7.4 compatible.
declare(strict_types=1);

// Where Google publishes the certificates that sign Firebase ID tokens (key id => PEM certificate).
const TOKEN_KEYS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
// Clock difference allowed between Google and this server, in seconds.
const TOKEN_LEEWAY = 60;

final class AuthError extends RuntimeException
{
}

// Checks a Firebase ID token and returns its uid. $keys: key id => PEM certificate or public key.
function verify_id_token(string $token, array $keys, string $project, int $now): string
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        throw new AuthError('Not a JWT.');
    }
    $header = json_decode(base64url_decode($parts[0]), true);
    $payload = json_decode(base64url_decode($parts[1]), true);
    $signature = base64url_decode($parts[2]);
    if (!is_array($header) || !is_array($payload)) {
        throw new AuthError('Unreadable token.');
    }
    if (($header['alg'] ?? '') !== 'RS256') {
        throw new AuthError('Wrong algorithm.');
    }
    $kid = $header['kid'] ?? '';
    if (!is_string($kid) || !isset($keys[$kid])) {
        throw new AuthError('Unknown key.');
    }
    if (openssl_verify($parts[0] . '.' . $parts[1], $signature, $keys[$kid], OPENSSL_ALGO_SHA256) !== 1) {
        throw new AuthError('Bad signature.');
    }
    if (($payload['aud'] ?? null) !== $project) {
        throw new AuthError('Wrong audience.');
    }
    if (($payload['iss'] ?? null) !== 'https://securetoken.google.com/' . $project) {
        throw new AuthError('Wrong issuer.');
    }
    $exp = $payload['exp'] ?? 0;
    $iat = $payload['iat'] ?? PHP_INT_MAX;
    $authTime = $payload['auth_time'] ?? PHP_INT_MAX;
    if (!is_int($exp) || $exp + TOKEN_LEEWAY < $now) {
        throw new AuthError('Expired.');
    }
    if (!is_int($iat) || $iat > $now + TOKEN_LEEWAY || !is_int($authTime) || $authTime > $now + TOKEN_LEEWAY) {
        throw new AuthError('Issued in the future.');
    }
    $uid = $payload['sub'] ?? '';
    if (!is_string($uid) || $uid === '' || strlen($uid) > 128) {
        throw new AuthError('No user.');
    }
    return $uid;
}

function base64url_decode(string $value): string
{
    $decoded = base64_decode(strtr($value, '-_', '+/') . str_repeat('=', (4 - strlen($value) % 4) % 4), true);
    return $decoded === false ? '' : $decoded;
}

// Google's current signing certificates, cached in private/cache/ for as long as Google's Cache-Control allows.
// Local runs (environment 'local') may use config 'local_token_keys' instead, for tests and trying the API.
function token_keys(): array
{
    $config = config();
    if (($config['environment'] ?? '') === 'local' && isset($config['local_token_keys'])) {
        return $config['local_token_keys'];
    }
    $cache = __DIR__ . '/cache/token-keys.json';
    if (is_file($cache)) {
        $cached = json_decode((string) file_get_contents($cache), true);
        if (is_array($cached) && ($cached['expires'] ?? 0) > time() && is_array($cached['keys'] ?? null)) {
            return $cached['keys'];
        }
    }
    $context = stream_context_create(['http' => ['timeout' => 5]]);
    $body = @file_get_contents(TOKEN_KEYS_URL, false, $context);
    $keys = $body === false ? null : json_decode($body, true);
    if (!is_array($keys) || !$keys) {
        throw new RuntimeException('Could not load the token keys.');
    }
    $maxAge = 3600;
    foreach ($http_response_header ?? [] as $line) {
        if (preg_match('/^cache-control:.*max-age=(\d+)/i', $line, $match)) {
            $maxAge = (int) $match[1];
        }
    }
    if (!is_dir(dirname($cache))) {
        @mkdir(dirname($cache), 0700, true);
    }
    @file_put_contents($cache, json_encode(['expires' => time() + $maxAge, 'keys' => $keys]), LOCK_EX);
    return $keys;
}

// The bearer token of this request, or ''. cPanel's Apache hides the Authorization header from PHP unless
// v1/.htaccess passes it on (it does).
function bearer_token(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $header = $value;
            }
        }
    }
    return preg_match('/^Bearer\s+(\S+)$/i', $header, $match) ? $match[1] : '';
}
