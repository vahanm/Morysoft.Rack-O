<?php
$api = false;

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

require_once('firebase.php');
require_once('functions.php');
require_once('actions.php');

require_once('app.php');
