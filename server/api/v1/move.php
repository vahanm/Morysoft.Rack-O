<?php
// POST /api/v1/move.php  {code, move_no, type, source?, slot?}: one move. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return make_move($uid, $input);
});
