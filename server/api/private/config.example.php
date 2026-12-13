<?php
// Copy to config.php (never committed; .gitignore). Test and production differ only in this file.
return [
    // 'production' or 'test'. Test never uses the production database or Firebase project (docs/backend.md).
    'environment' => 'test',
    'db' => [
        'host' => 'localhost',
        'name' => 'parapam_racko_test',
        'user' => 'parapam_racko_test',
        'password' => '',
        // Local only, instead of the four above: 'dsn' => 'sqlite:' . __DIR__ . '/../../../.local/racko.sqlite',
    ],
];
