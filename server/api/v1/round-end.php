<?php
// POST /api/v1/round-end.php  {code}: the organizer stops the round without a winner. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return stop_round($uid, $input);
});
