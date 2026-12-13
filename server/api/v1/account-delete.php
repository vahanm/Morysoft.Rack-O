<?php
// POST /api/v1/account-delete.php  Deletes the player's account and game data (docs/backend.md, Privacy).
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return delete_account($uid);
});
