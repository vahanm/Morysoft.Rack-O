<?php
// Copy to config.php (never committed; .gitignore). Test and production differ only in this file.
return [
    // 'production', 'test' or 'local' (a PC only). Test never uses the production database or Firebase project.
    'environment' => 'test',
    'db' => [
        'host' => 'localhost',
        'name' => 'parapam_racko_test',
        'user' => 'parapam_racko_test',
        'password' => '',
        // Local only, instead of the four above: 'dsn' => 'sqlite:' . __DIR__ . '/../../../.local/racko.sqlite',
    ],
    // The Firebase project whose ID tokens are accepted (aud and iss of the token) and whose accounts are deleted.
    'firebase_project' => 'rack-o',
    // Live writes to the Realtime Database and Firebase account deletion, with the project's service account (the
    // admin key JSON from the Firebase console; it stays in this folder, never committed). Leave out to turn both off.
    'firebase' => [
        'database_url' => 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app',
        'service_account' => __DIR__ . '/service-account.json',
        // Test only: every live path under this node (dev/live/…) when test shares the production project.
        // 'root' => 'dev',
    ],
    // Sites allowed to call the API from a browser (CORS). Apps without an Origin header are not affected.
    'allowed_origins' => ['https://rack-o.web.app', 'http://localhost:5193'],
    // Only when 'environment' is 'local': key id => PEM public key, used instead of Google's keys (tests).
    // 'local_token_keys' => [],
];
