<?php
// POST /api/v1/push-register.php  {token, lang}: saves this device's FCM token for push notifications. (docs/push.md)
declare(strict_types=1);

require_once __DIR__ . '/../private/bootstrap.php';

handle('POST', function (string $uid, array $input): array {
    return push_register($uid, $input);
});
