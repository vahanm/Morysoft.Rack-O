<?php
// Firebase from PHP with the project's service account (docs/backend.md): a Google access token, writes to the
// Realtime Database (the live channel) and deleting a Firebase Auth user. PHP 7.4 compatible.
// Live writes are on only when config 'firebase' names a service account file; tests and local runs leave it out.
declare(strict_types=1);

const GOOGLE_OAUTH_URL = 'https://oauth2.googleapis.com/token';
const FIREBASE_SCOPES = 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email '
    . 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform';

// ['project', 'database_url', 'service_account' (file path), 'cache_dir', 'root'] or null when live writes are off.
// 'root' puts every live path under one node ('dev' → dev/live/…), so a test API can share the production project.
// Tests pass their own settings (an empty array turns Firebase off).
function firebase_settings(?array $set = null, bool $reset = false): ?array
{
    static $settings = null;
    static $loaded = false;
    if ($set !== null || $reset) {
        $settings = $set ?: null;
        $loaded = true;
    }
    if (!$loaded) {
        $loaded = true;
        try {
            $config = config();
            if (!empty($config['firebase']['service_account']) && !empty($config['firebase']['database_url'])) {
                $settings = [
                    'project' => (string) $config['firebase_project'],
                    'database_url' => rtrim((string) $config['firebase']['database_url'], '/'),
                    'service_account' => (string) $config['firebase']['service_account'],
                    'cache_dir' => __DIR__ . '/cache',
                    'root' => trim((string) ($config['firebase']['root'] ?? ''), '/'),
                ];
            }
        } catch (RuntimeException $e) {
            $settings = null;
        }
    }
    return $settings;
}

// Sends one HTTP request: (method, url, headers, body, timeout seconds?) => [status, body]. Tests replace it.
function firebase_transport(?callable $set = null, bool $reset = false): callable
{
    static $transport = null;
    if ($set !== null || $reset) {
        $transport = $set;
    }
    return $transport ?? 'http_request';
}

function http_request(string $method, string $url, array $headers, ?string $body, int $timeout = 8): array
{
    $context = stream_context_create(['http' => [
        'method' => $method,
        'header' => implode("\r\n", $headers),
        'content' => $body ?? '',
        'ignore_errors' => true,
        'timeout' => $timeout,
    ]]);
    $response = @file_get_contents($url, false, $context);
    if ($response === false || !isset($http_response_header[0])) {
        throw new RuntimeException("No answer from $method " . strtok($url, '?'));
    }
    return [(int) explode(' ', $http_response_header[0])[1], $response];
}

// A Google access token for the service account (JWT bearer grant), kept until a minute before it expires, in memory
// and in the cache folder (private/, never served).
function firebase_access_token(): string
{
    static $memory = null;
    $settings = firebase_settings();
    if ($settings === null) {
        throw new RuntimeException('Firebase is not configured.');
    }
    $now = time();
    if ($memory !== null && $memory['expires'] > $now + 60 && $memory['account'] === $settings['service_account']) {
        return $memory['token'];
    }
    $cacheFile = $settings['cache_dir'] . '/google-token-' . substr(sha1($settings['service_account']), 0, 12) . '.json';
    if (is_file($cacheFile)) {
        $cached = json_decode((string) file_get_contents($cacheFile), true);
        if (is_array($cached) && ($cached['expires'] ?? 0) > $now + 60) {
            $memory = $cached + ['account' => $settings['service_account']];
            return $cached['token'];
        }
    }
    $account = json_decode((string) @file_get_contents($settings['service_account']), true);
    if (!is_array($account) || empty($account['client_email']) || empty($account['private_key'])) {
        throw new RuntimeException('Unreadable service account file.');
    }
    $encode = function (array $part): string {
        return rtrim(strtr(base64_encode(json_encode($part)), '+/', '-_'), '=');
    };
    $tokenUrl = $account['token_uri'] ?? GOOGLE_OAUTH_URL;
    $unsigned = $encode(['alg' => 'RS256', 'typ' => 'JWT']) . '.' . $encode([
        'iss' => $account['client_email'],
        'scope' => FIREBASE_SCOPES,
        'aud' => $tokenUrl,
        'iat' => $now,
        'exp' => $now + 3600,
    ]);
    if (!openssl_sign($unsigned, $signature, $account['private_key'], OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('Could not sign the token request.');
    }
    $assertion = $unsigned . '.' . rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
    [$status, $body] = (firebase_transport())('POST', $tokenUrl, ['Content-Type: application/x-www-form-urlencoded'],
        http_build_query(['grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $assertion]));
    $answer = json_decode($body, true);
    if ($status !== 200 || !is_array($answer) || empty($answer['access_token'])) {
        throw new RuntimeException("Google refused the token request ($status).");
    }
    $memory = ['token' => $answer['access_token'], 'expires' => $now + (int) ($answer['expires_in'] ?? 3600),
        'account' => $settings['service_account']];
    if (!is_dir($settings['cache_dir'])) {
        @mkdir($settings['cache_dir'], 0700, true);
    }
    @file_put_contents($cacheFile, json_encode(['token' => $memory['token'], 'expires' => $memory['expires']]), LOCK_EX);
    @chmod($cacheFile, 0600);
    return $memory['token'];
}

// One multi-path update of the Realtime Database: path => value (null deletes). Applied all at once.
function rtdb_update(array $paths): void
{
    if (!$paths) {
        return;
    }
    $settings = firebase_settings();
    $root = trim((string) ($settings['root'] ?? ''), '/');
    if ($root !== '') {
        $prefixed = [];
        foreach ($paths as $path => $value) {
            $prefixed["$root/$path"] = $value;
        }
        $paths = $prefixed;
    }
    $url = $settings['database_url'] . '/.json?access_token=' . rawurlencode(firebase_access_token());
    [$status, $body] = (firebase_transport())('PATCH', $url, ['Content-Type: application/json'],
        json_encode($paths, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    if ($status !== 200) {
        throw new RuntimeException("Realtime Database update failed ($status): " . substr($body, 0, 200));
    }
}

// Deletes a Firebase Auth account (email and password). An account that is already gone counts as deleted.
function firebase_delete_user(string $uid): void
{
    $settings = firebase_settings();
    $url = 'https://identitytoolkit.googleapis.com/v1/projects/' . rawurlencode($settings['project']) . '/accounts:delete';
    [$status, $body] = (firebase_transport())('POST', $url,
        ['Content-Type: application/json', 'Authorization: Bearer ' . firebase_access_token()], json_encode(['localId' => $uid]));
    if ($status !== 200 && strpos($body, 'USER_NOT_FOUND') === false) {
        throw new RuntimeException("Deleting the Firebase account failed ($status).");
    }
}

// The live writer (live.php publish_room): replaces the room's members, table and hands, and each player's entry in
// their room list, in one update. A closed room is removed from the live channel.
function firebase_live_write(array $data, array $table, array $hands): void
{
    $room = $data['room'];
    $code = $room['code'];
    $paths = [];
    $past = rows('SELECT uid FROM room_players WHERE room_id = ? AND left_at IS NOT NULL', [(int) $room['id']]);
    foreach ($past as $row) {
        $paths["live/users/{$row['uid']}/rooms/$code"] = null;
    }
    if ($room['closed_at'] !== null) {
        $paths["live/rooms/$code"] = null;
        $paths["live/hands/$code"] = null;
        rtdb_update($paths);
        return;
    }
    $members = [];
    $round = $data['round'];
    $status = $round === null ? 'lobby' : ($round['status'] === 'playing' ? 'playing' : 'between_rounds');
    foreach ($data['members'] as $member) {
        $members[$member['uid']] = true;
        $paths["live/users/{$member['uid']}/rooms/$code"] = [
            'name' => $room['name'],
            'status' => $status,
            'my_turn' => $round !== null && $round['turn'] === $member['uid'],
            'organizer' => $room['organizer_uid'] === $member['uid'],
            'players' => count($data['members']),
            'updated' => gmdate('c'),
        ];
    }
    $paths["live/rooms/$code/members"] = $members;
    $paths["live/rooms/$code/table"] = $table;
    $paths["live/hands/$code"] = $hands ?: null;
    rtdb_update($paths);
}

// Removes a player's own live entries (their room list); used when the account is deleted.
function firebase_forget_user(string $uid): void
{
    rtdb_update(["live/users/$uid" => null]);
}
