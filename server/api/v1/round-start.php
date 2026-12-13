<?php
// POST /api/v1/round-start.php  {code}: the organizer deals a round. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return start_round($uid, $input);
});
