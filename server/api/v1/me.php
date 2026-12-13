<?php
// GET /api/v1/me.php  The player's profile; made on the first call. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('GET', function (string $uid, array $input): array {
    return profile($uid);
});
