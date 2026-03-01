<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$api = true;

// State
$action = false;
$update = false;

$room = false;
$organizer = false;
$invitation_id = false;

$player = false;
$player_name = false;
$player_emojy = false;

$selected_card = false;

extract($_GET);

$state = false;
$game = false;
$profile = false;
$profiles = false;
$winner = false;
$player_scores = false;
$my_turn = false;

try {
    require_once('firebase.php');
    require_once('functions.php');
    require_once('api-actions.php');

    // If we reached here without exiting, it means no action was matched or no exit occurred
    return_json([
        'status' => 'success',
        'message' => 'API request processed',
        'data' => [
            'action' => $action,
            'room' => $room,
            'player' => $player
        ]
    ]);
}
catch (Exception $e) {
    return_json([
        'status' => 'error',
        'message' => $e->getMessage(),
        'error_code' => $e->getCode() ?: 500
    ]);
}
