<?php
// POST /api/v1/room-create.php  {name?, max_players?, target_score?, show_*?}: a new room; the caller organizes it. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return create_room($uid, $input);
});
