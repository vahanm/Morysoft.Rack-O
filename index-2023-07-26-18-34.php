<?php
function GUID() {
    if (function_exists('com_create_guid') === true) {
        return trim(com_create_guid(), '{}');
    }

    return sprintf('%04X%04X-%04X-%04X-%04X-%04X%04X%04X', mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(16384, 20479), mt_rand(32768, 49151), mt_rand(0, 65535), mt_rand(0, 65535), mt_rand(0, 65535));
}

function to_did($guid) {
	return substr($guid, 0, 4);
}

function go_to($room, $player) {
	$header = 'Location: /';
	
	if ($room && $player) {
		$header .= "?room=$room&player=$player";
	}
	
	header($header);
	exit();
}

function get_new_game($players, $turn = null) {
	$count = count($players);
	$cards = range(1, 20 + $count * 10, 1);
	
	shuffle($cards);
	
	$player_cards = [];
	
	foreach ($players as $player) {
		$player_cards[$player] = array_splice($cards, 0, 10);
	}
	
	$open_cards = array_splice($cards, 0, 1);
	$closed_cards = $cards;
	
	$game = [
		'turn' => $turn ?: $players[0],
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
	return file_put_contents(file_path($name), json_encode($data));
}

function read_file($name) {
	return json_decode(file_get_contents(file_path($name)), true);
}

function get_file_version($name) {
	return filemtime(file_path($name));
}

function save_state() {
	global $room, $state;
	
	return save_file("rooms/$room", $state);
}

function read_state() {
	global $room, $state;
	
	$state = read_file("rooms/$room");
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
		'player_id' => $room,
		'room_id' => $player,
	]);
}

function score($cards) {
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
	
	return $s * 5 + ($s === 10 && $f > 2 ? 25 * 2 ** max($f - 3, 0) : 0);
}

function get_total_score($player) {
	global $history;
	
	$s = 0;
	
	foreach ($history as $h) {
		$s += score($h['player_cards'][$player]);
	}
	
	return $s;
}

$action = false;
$room = false;
$player = false;
$selected_card = false;
$invitation_id = false;
$my_turn = false;
$winner = false;
$player_scores = false;
$new_room = false;
$update = false;

extract($_GET);

if ($update) {
	for ($i = 0; $i < 10 && get_state_version() == $update; $i++) {
		usleep(0.33 * 1000 * 1000);
	}
	
	return_json(get_state_version() != $update);
}

if ($new_room) {
	$room = GUID();
	
	$players = array_map('GUID', range(1, $new_room));
	
	$state = [
		'players' => $players,
		'game' => get_new_game($players),
		'history' => [],
	];
	
	save_state();
	
	go_to($room, $players[0]);
}

if ($room) {
	read_state();
	
	extract($state, EXTR_REFS);
	extract($game, EXTR_REFS);
	
	$player_scores = [];
	
	foreach ($player_cards as $p => $c) {
		$player_scores[$p] = $s = score($c);
		
		if ($s > 50 || $s === 50 && count($players) > 2) {
			$winner = $p;
		}
	}
	
	$my_cards = &$player_cards[$player];
	$my_turn = $turn === $player;
	
	if ($selected_card !== false) {
		if (!$my_turn) {
			go_to($room, $player);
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
		$turn = $players[(array_search($turn, $players) + 1) % count($players)];
		
		save_state();
		
		go_to($room, $player);
		//go_to($room, $turn);
	}
	
	if ($action === 'new_card') {
		if (!$my_turn) {
			go_to($room, $player);
		}
		
		if (count($closed_cards) === 0) {
			$new_card = array_pop($open_cards);
		} else {
			$new_card = array_shift($closed_cards);
		}
		
		save_state();
		
		go_to($room, $player);
	}

	if ($action === 'new_game') {
		$history[] = $game;
		$game = get_new_game($players, $turn);
		
		save_state();
		
		go_to($room, $player);
	}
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
	<style>
		.o-cards-wrapper {
			
		}
		
		.o-card {
			width: 60px;
			height: 60px;
			border-radius: 50%;
			margin-bottom: 60px;
		}
		
		@media only screen and (max-width: 767px) {
			.o-card:nth-child(even) {
				transform: translateY(50px);
				margin-left: -30px;
				margin-right: -30px;
			}
		}
		
		@media only screen and (min-width: 768px) {
			
		}
	</style>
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
	if (is_string($player)) {
		$player = array_search($turn, $players);
	}
	
	?>
	<span>P<?= $player + 1 ?></span>
	<?php
}

?><!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
	<title>Rack-O</title>
	<link rel="manifest" href="/manifest.json">
	<link
		href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css"
		rel="stylesheet" />
	<link
		href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css"
		rel="stylesheet"
		integrity="sha384-rbsA2VBKQhggwzxH7pPCaAqO46MgnOM80zW1RWuH61DGLwZJEdK2Kadq2F9CUG65"
		crossorigin="anonymous" />
</head>
<body>
	<div class="container">
		<?php if ($room) : ?>
		<form>
			<input type="hidden" name="room" value="<?= $room ?>" />
			<input type="hidden" name="player" value="<?= $player ?>" />
			
			<h2 class="mt-3">Game</h2>
			
			<button
				type="submit"
				name="action"
				value="new_game"
				class="btn btn-success"
				<?php if (!$winner || !$my_turn) echo 'disabled' ?>>New Game</button>
				
			<h2 class="mt-3">Table</h2>
			
			<button
					class="btn btn-lg btn-<?= $my_turn && !$new_card ? 'primary' : 'outline-secondary' ?>"
					disabled><? if ($new_card) echo '<del>' ?><?= $open_cards[0] ?></button>
					
				<button
					class="btn btn-lg btn-<?= $my_turn && $new_card ? 'success' : 'outline-secondary' ?>"
					disabled><?= $new_card ? ($my_turn ? $new_card : '??') : '--' ?></button>
					
				<button
					type="submit" 
					class="btn btn-lg btn-outline-info" 
					name="action" 
					value="new_card"
					<?php if ($winner || $new_card || !$my_turn) echo 'disabled' ?>>New card (<?= count($closed_cards) ?: '∞' ?>)</button>
			
			<button
					type="submit" 
					class="btn btn-lg btn-outline-warning" 
					name="selected_card" 
					value="-1"
					<?php if ($winner || !$new_card || !$my_turn) echo 'disabled' ?>>SKIP</button>
			
			<?php if ($winner) : ?>
			<h4 class="mt-3">Closed cards</h4>
			<?php
			draw_cards(count($closed_cards) ? $closed_cards : $open_cards, true);
			?>
			<?php endif ?>
			
			<h2 class="mt-3">
				<span class="position-relative">
					Me <?php draw_player_id($player) ?>
				<?php if ($winner) : ?>
					<?php if ($winner === $player) : ?>
					<span class="badge text-bg-success">WIN</span>
					<?php else : ?>
					<span class="badge text-bg-danger">LOSE</span>
					<?php endif ?>
				<?php elseif ($my_turn) : ?>
					<div class="spinner-grow spinner-grow-sm text-danger" role="status"></div>
				<?php endif ?>
				</span>, Score: <?= score($my_cards) ?> + <?= get_total_score($player) ?>
			</h2>
			
			<?php
			draw_cards_v3($my_cards, !$my_turn || $winner);
			?>
			
		</form>
		
		<div>
			<?php foreach ($players as $i => $p) :
				if ($p != $player) :  ?>
			<h2 class="mt-3">
				Opponent <?= draw_player_id($i) ?>
				<?php if ($winner === $p) : ?>
					<span class="badge text-bg-warning">WIN</span>
				<?php elseif ($turn === $p && !$winner) : ?>
					<div class="spinner-border spinner-border-sm text-secondary" role="status"></div>
				<?php endif ?>, Score: <?= $winner ? $player_scores[$p] : '?' ?> + <?= get_total_score($p) ?>
			</h2>
				<?php /*<div class="input-group mb-3">
					<span class="input-group-text">Link</span>
					<input
						type="text"
						class="form-control"
						readonly 
						value="<?= isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://' ?><?= $_SERVER['HTTP_HOST'] ?>?room=<?= $room ?>&player=<?= $p ?>">
					<button class="btn btn-outline-secondary" type="button"><i class="bi bi-share"></i> <span class="d-none d-sm-inline">Share</span></button>
					<button class="btn btn-outline-secondary" type="button"><i class="bi bi-clipboard"></i> <span class="d-none d-sm-inline">Copy</span></button>
					<button class="btn btn-outline-secondary" type="button"><i class="bi bi-box-arrow-up-right"></i> <span class="d-none d-sm-inline">Open</span></button>
				</div><?php */ ?>
				
				<?php if ($winner) draw_cards_v3($player_cards[$p], true) ?>
					
				<a target="_blank" href="<?= isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://' ?><?= $_SERVER['HTTP_HOST'] ?>?room=<?= $room ?>&player=<?= $p ?>">
					Invitation link
				</a>
			<?php endif; endforeach; ?>
		</div>
		
		<?php if (count($history)) : ?>
		<div>
			<h2 class="mt-3">History</h2>
			<div class="table-responsive">
				<table class="table table-sm">
					<thead>
						<tr>
							<th scope="col">#</th>
							<th scope="col">Player</th>
							<th scope="col">Score</th>
							<th scope="col">Cards</th>
						</tr>
					</thead>
					<tbody>
					<?php $hf = count($history) - 1; $ht = max(0, $hf - 10); for ($n = $hf; $n >= $ht; $n--) : $h = $history[$n]; ?>
						<?php foreach ($players as $i => $p) : ?>
						<tr>
							<?php if ($i === 0) : ?>
							<th scope="row" rowspan="<?= count($players) ?>"><?= $n + 1 ?></th>
							<?php endif ?>
							<td>#<?= $i + 1 ?></td>
							<td><?= score($h['player_cards'][$p]) ?></td>
							<td><?= implode(', ', $h['player_cards'][$p]) ?></td>
						</tr>
						<?php endforeach ?>
					<?php endfor ?>
						
					</tbody>
				</table>
			</div>
		</div>
		<?php endif ?>
		
		<?php endif ?>
		
		<h4 class="mt-3">Room: #<?= to_did($room) ?></h4>
		
		<form>
			<div class="btn-group" role="group">
				<span class="btn btn-secondary">New Room for</span>
				<button type="submit" name="new_room" value="2" class="btn btn-warning">2</button>
				<button type="submit" name="new_room" value="3" class="btn btn-warning">3</button>
				<button type="submit" name="new_room" value="4" class="btn btn-warning">4</button>
			</div>
			<?php if ($room) : ?>
			<button type="submit" name="action" value="leave" class="btn btn-danger">Leave Room</button>
			<?php endif ?>
		</form>
		<?php /*
		<h4>Join to room</h4>
		<form>
			<input name="invitation_id" class="form-control" value="<?= $invitation_id ?>" />
			<button type="submit" name="action" value="join" class="btn btn-primary">Enter room</button>
		</form>
		*/ ?>
		<?php /*
		<h2 class="mt-3">Debug</h2>
		<code>
			<?php
			var_dump($state);
			?>
		</code>
		*/ ?>
	</div>
	
	<script
		src="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/js/bootstrap.bundle.min.js"
		integrity="sha384-kenU1KFdBIe4zVF0s0G1M5b4hcpxyD9F7jL+jjXkk+Q2h455rYXK/7HAuoJl+0I4"
		crossorigin="anonymous"></script>
		
	
	<script>
	function update(interval) {
		setTimeout(() => {
			fetch('<?= "/?room=$room&player=$player&update=" . get_state_version() ?>')
				.then(res => res.json())
				.then(res => {
					console.log('update', res);
					
					if (res) {
						location.reload();
					} else {
						update(interval);
					}
				}, e => {
					console.log('update', e);
					
					update(Math.min(interval * 2, 15000));
				});
		}, interval);
	}
	
	update(<?= ((!$my_turn || $winner) && $room) ? '2000' : '10000' ?>);
	</script>
</body>
</html>
