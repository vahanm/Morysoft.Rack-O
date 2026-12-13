<?php
// GET /api/v1/rooms.php  The player's open rooms. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('GET', function (string $uid, array $input): array {
    return my_rooms($uid);
});
