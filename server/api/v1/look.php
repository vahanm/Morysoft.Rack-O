<?php
// POST /api/v1/look.php  {code}: Look, a Powerful powerup: the other racks, once. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return look_racks($uid, $input);
});
