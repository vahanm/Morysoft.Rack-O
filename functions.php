<?php

class NotImplementedException extends BadMethodCallException { }

function esc_attr($text) {
	return htmlspecialchars($text, ENT_QUOTES);
}

function esc_html($text) {
	return htmlspecialchars($text, ENT_HTML5);
}

function GUID() {
    if (function_exists('com_create_guid') === true) {
        return trim(com_create_guid(), '{}');
    }

    return sprintf('%04X%04X-%04X-%04X-%04X-%04X%04X%04X', mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(16384, 20479), mt_rand(32768, 49151), mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(0, 65535));
}

function get_base_url() {
	return (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://') . $_SERVER['HTTP_HOST'];
}

function to_did($guid) {
	return substr($guid, 0, 4);
}

function go_to_json($player, $room = false, $invitation_id = null) {
	return return_json([
			'player' => $player,
			'room' => $room,
			'invitation_id' => $invitation_id,
		]);
}

function go_to($player, $room = false, $invitation_id) {
	global $api;
	
	if ($api) {
		return go_to_json($player, $room, $invitation_id);
	}
	
	$header = 'Location: /';
	
	if ($player) {
		$header .= "?player=$player";
	
		if ($room) {
			$header .= "&room=$room";
		}
	
		if ($invitation_id) {
			$header .= "&invitation_id=$invitation_id";
		}
	}
	
	header($header);
	exit();
}

function get_cards_count($players) {
	return 20 + count($players) * 10;
}

function get_new_game($players, $turn = null) {
	$cards = range(1, get_cards_count($players), 1);
	
	shuffle($cards);
	
	$player_cards = [];
	
	foreach ($players as $player => $x) {
		$player_cards[$player] = array_splice($cards, 0, 10);
	}
	
	$open_cards = array_splice($cards, 0, 1);
	$closed_cards = $cards;
	
	$game = [
		'turn' => $turn ?: array_keys($players)[0],
		'closed_cards' => $closed_cards,
		'open_cards' => $open_cards,
		'player_cards' => $player_cards,
		'new_card' => false,
		'winner' => false,
	];
	
	return $game;
}

function file_path($name) {
	return getcwd() . "/$name.json";
}

function save_file($name, $data) {
	file_put_contents(file_path($name), json_encode($data));
	
	return firebasePut($name, $data);
}

function read_file($name) {
	$data = firebaseGet($name);
	
	//var_dump($data);
	//exit();
	
	if (!$data) {
		//$data = json_decode(file_get_contents(file_path($name)), true);
	}
	
	return $data;
}

function get_file_version($name) {
	$path = file_path($name);
	
	clearstatcache(true, $path);
	
	return filemtime($path);
}

function save_state() {
	global $room, $state;
	
	return save_file("rooms/$room", $state);
}

function read_state() {
	global $room, $state;
	
	$state = read_file("rooms/$room");
}

function save_profile() {
	global $player, $profile;
	
	return save_file("players/$player", $profile);
}

function get_profile($player) {
	return read_file("players/$player");
}

function read_profile($p = false) {
	global $player, $profile;
	
	$profile = get_profile($player);
}

function get_state_version() {
	global $room;
	
	return get_file_version("rooms/$room");
}

function return_json($data) {
	header('Access-Control-Allow-Origin: *');
	header('Content-type: application/json; charset=utf-8');
	
	echo json_encode($data);
	
	exit();
}

function create_new_invitation($room, $player) {
	return save_file("invitations/$invitation_id", [
		'player_id' => $player,
		'room_id' => $room,
	]);
}

function score($cards) {
	global $players;
	
	$l = -1;
	$s = 0;
	
	$f = 1;
	$q = 1;
	
	foreach ($cards as $c) {
		if ($c < $l) {
			break;
		}
		
		if ($c == $l +1) {
			$q++;
		} else {
			if ($q > $f) {
				$f = $q;
			}
			
			$q = 1;
		}
		
		if ($q > $f) {
			$f = $q;
		}
		
		$l = $c;
		$s++;
	}
	
	if (count($players) === 2) {
		return $s * 5 + ($s === 10 && $f > 2 ? 25 * 2 ** max($f - 3, 0) : 0);
	} else {
		return $s * 5 + ($s === 10 ? 25 * (($f > 2 ? 2 ** max($f - 2, 0) : 0) + 1) : 0);
	}
}

function get_total_score($player) {
	global $history;
	
	$s = 0;
	
	foreach ($history as $h) {
		$s += score($h['player_cards'][$player]);
	}
	
	return $s;
}

function draw_cards($cards, $disabled) {
	?>
	<div class="btn-group -vertical -btn-group-lg -ms-1" role="group">
	<?php
	$color = 'primary';
	
	foreach ($cards as $i => $n) :
		$nc = $i < 9 ? $cards[$i + 1] : -1;
		$pc = $i > 0 ? $cards[$i - 1] : -1;
		
		if ($n === $nc - 1 && $n !== $pc + 1) :
			$color = $color === 'primary' ? 'info' : 'primary';
		endif ?>
	
	<button
		type="submit"
		class="btn <?= 
						($n === $nc - 1 || $n === $pc + 1) ? ($i % 2 === 0 ? 'btn-' . $color: 'active btn-' . $color) : 'btn-outline-' . $color
							 ?>" 
		name="selected_card" 
		value="<?= $i ?>"
		<?php if ($disabled) echo 'disabled' ?>><?= $n ?></button>
		
	<?php
	endforeach;
	?>
</div>
<?php
}
	
function draw_cards_v2($cards, $disabled) {
	?>
	<div class="list-group" role="group">
	<?php
	$color = 'primary';
	
	foreach ($cards as $i => $n) :
		$nc = $i < 9 ? $cards[$i + 1] : -1;
		$pc = $i > 0 ? $cards[$i - 1] : -1;
		
		if ($n === $nc - 1 && $n !== $pc + 1) :
			$color = $color === 'primary' ? 'info' : 'primary';
		endif ?>
	
	<button
		type="submit"
		class="list-group-item list-group-item-action <?= 
						($n === $nc - 1 || $n === $pc + 1) ? ($i % 2 === 0 ? 'list-group-item-' . $color : 'list-group-item-' . $color) : ''
							 ?>" 
		name="selected_card" 
		value="<?= $i ?>"
		<?php if ($disabled) echo 'disabled' ?>><?= $n ?></button>
		
	<?php
	endforeach;
	?>
</div>
<?php
}

function draw_cards_v3($cards, $disabled) {
	?>
	<div class="o-cards-wrapper" role="group">
	<?php
	$color = 'primary';
	$l = 0;
	
	foreach ($cards as $i => $n) :
		$nc = $i < 9 ? $cards[$i + 1] : -1;
		$pc = $i > 0 ? $cards[$i - 1] : -1;
		
		if ($n === $nc - 1 && $n !== $pc + 1) :
			$color = $color === 'primary' ? 'info' : 'primary';
		endif ?>
	
	<button
		type="submit"
		class="o-card position-relative btn --btn-lg <?= 
						($n === $nc - 1 || $n === $pc + 1) ? 'btn-' . $color : 'btn-outline-primary'
							 ?>" 
		name="selected_card" 
		value="<?= $i ?>"
		<?php if ($disabled) echo 'disabled' ?>>
			<span class="position-absolute top-0 start-50 translate-middle badge rounded-pill bg-<?= $n > $l ? 'success' : 'secondary' ?>">
			<?= ($i + 1) * 5 ?>
			</span>
			<span class="fs-4"><?= $n ?></span>
		</button>
	<?php
		$l = $n > $l ? $n : 99;
	endforeach;
	?>
</div>
<?php
}

function draw_player_id($player) {
	global $players;
	
	if (is_string($player)) {
		$player = array_search($player, $players);
	}
	
	?>
	<span>P<?= $player + 1 ?></span>
	<?php
}

function get_part($name) {
	return __DIR__ . "/page-parts/$name.php";
}

function draw_emoji($emoji) {
	if (is_string($emoji)) {
		foreach (read_file('emoji') as $e) {
			if ($e['code'] === $emoji) {
				$emoji = $e;
				break;
			}
		}
	}
	?>
		<img
			class="single-emoji"
			alt="<?= $emoji['code'] ?>"
			src="<?= $emoji['src'] ?>"
			/>
	<?php
}
