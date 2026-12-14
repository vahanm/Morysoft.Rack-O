<?php
// POST /api/v1/push-unregister.php  {token}: forgets this device's FCM token (push off, sign-out). (docs/push.md)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return push_unregister($uid, $input);
});
