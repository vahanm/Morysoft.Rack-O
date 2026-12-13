<?php
// GET /api/v1/room.php  ?code=: the room as the player sees it, with its history. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('GET', function (string $uid, array $input): array {
    return room_detail($uid, $input);
});
