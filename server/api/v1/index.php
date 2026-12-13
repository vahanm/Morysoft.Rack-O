<?php
// GET /api/v1/: says which API this is; no login needed.
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
echo json_encode(['api' => 'rack-o', 'version' => 1]);
