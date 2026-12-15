<?php
// POST /api/v1/cart.php  {code, cart}: the player's powerup picks in a Powerful room. (docs/backend.md, API)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return set_cart($uid, $input);
});
