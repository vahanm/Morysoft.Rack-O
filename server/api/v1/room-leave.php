<?php
// POST /api/v1/room-leave.php  {code}: leaves a room between rounds. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return leave_room($uid, $input);
});
