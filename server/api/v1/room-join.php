<?php
// POST /api/v1/room-join.php  {code}: joins a room by its invite code. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return join_room($uid, $input);
});
