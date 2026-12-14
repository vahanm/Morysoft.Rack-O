<?php
// POST /api/v1/profile.php  {name?, emoji?, notify?}: changes the name, emoji or push choice (turn, all). (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return update_profile($uid, $input);
});
