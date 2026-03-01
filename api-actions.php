<?php

$time_start = microtime(true);

// Actions

if ($action === 'new_room') {
	$room = GUID();

	$state = [
		'players' => [$player => true],
		'game' => false,
		'history' => [],
		'organizer' => $player,
		'display_name' => $display_name ?: 'A Modern Game',
		'settings' => [
			'show_closed_cards' => ($show_closed_cards === 'true'),
			'show_new_card' => ($show_new_card === 'true'),
			'show_open_cards' => ($show_open_cards === 'true'),
			'show_player_cards' => ($show_player_cards === 'true'),
			'show_player_score' => ($show_player_score === 'true'),
		],
	];

	save_state();

	go_to_json($player, $room);
}

if ($action === 'join_room' && $player && $invitation_id) {
	$room = $invitation_id;

	read_state();

	extract($state, EXTR_REFS);

	$players[$player] = true;

	save_state();

	go_to_json($player, $room);
}

if ($player) {
	read_profile();

	if (!$profile) {
		$profile = [
			'player_name' => 'Anonymous', // Default name
			'player_emoji' => false
		];
	}

	if ($action === 'update_player') {
		$profile['player_name'] = $player_name;

		save_profile();

		go_to_json($player, $room);
	}

	//if ($action === 'set_player_emoji') {
	if ($player_emojy !== false) {
		read_profile();

		$profile['player_emoji'] = $player_emojy;

		save_profile();

		go_to_json($player, $room);
	}

	extract($profile, EXTR_REFS);
}

if ($room) {
	read_state();

	extract($state, EXTR_REFS);
	extract($game, EXTR_REFS);

	$profiles = [];
	$player_scores = [];

	foreach ($player_cards as $p => $c) {
		//$profiles[$p] = get_profile($p);

		$player_scores[$p] = $s = score($c);

		if ($s > 50 || $s === 50 && count($players) > 2) {
			$winner = $p;
		}
	}

	$my_cards = & $player_cards[$player];
	$my_turn = $turn === $player;
	$is_organizer = $organizer === $player;

	if ($selected_card !== false) {
		if (!$my_turn) {
			go_to_json($player, $room);
		}

		if ($new_card) {
			array_unshift($open_cards, $new_card);
			$new_card = false;
		}

		// swapping cards
		if ($selected_card != -1) {
			$c = $open_cards[0];
			$open_cards[0] = $my_cards[$selected_card];
			$my_cards[$selected_card] = $c;
		}

		// changing turn
		$turn = array_keys($players)[(array_search($turn, array_keys($players)) + 1) % count($players)];

		save_state();

		go_to_json($player, $room);
	}

	if ($action === 'new_card') {
		if (!$my_turn) {
			go_to_json($player, $room);
		}

		if (count($closed_cards) === 0) {
			$new_card = array_pop($open_cards);
		}
		else {
			$new_card = array_shift($closed_cards);
		}

		save_state();

		go_to_json($player, $room);
	}

	if ($action === 'new_game' || $action === 'new_set') {
		$history[] = $game;
		$game = get_new_game($players, $turn);

		if ($action === 'new_set') {
			$sets[] = [
				'history' => $history,
			];

			$history = [false];
		}

		save_state();

		go_to_json($player, $room);
	}
}
