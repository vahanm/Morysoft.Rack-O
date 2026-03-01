<?php

if (!$state)
	return;

?>
<h2 class="mt-3">Opponents</h2>

<div class="table-responsive">
	<table class="table table-sm">
		<thead>
			<tr>
				<th scope="col">#</th>
				<th scope="col">Name</th>
				<th scope="col">Current Score</th>
				<th scope="col">Total Score</th>
			</tr>
		</thead>
		<tbody>
		<?php foreach ($players as $i => $p) :
			$r = isset($profiles[$p]) ? $profiles[$p] : false;
			?>
			<tr>
				<th><?= $i + 1 ?></th>
				<td>
					<?php draw_emoji($r && isset($r['player_emoji']) ? $r['player_emoji'] : '🙂') ?>
					<span><?= $r ? $r['player_name'] : draw_player_id($i) ?></span>
					
					<?php if ($p === $player) : ?>
					<span class="badge text-bg-info">ME</span>
					<?php endif ?>
				</td>
				<td>
					<span><?= $winner || $p === $player ? $player_scores[$p] : '?' ?></span>
					
					<?php if ($winner === $p) : ?>
						<span class="badge text-bg-warning">WIN</span>
					<?php elseif ($turn === $p && !$winner) : ?>
						<div class="spinner-border spinner-border-sm text-secondary" role="status"></div>
					<?php endif ?>
				</td>
				<td><?= get_total_score($p) ?></td>
			</tr>
			<?php if ($winner && $p != $player) : ?>
			<tr>
				<td colspan="4">
				<?php draw_cards_v3($player_cards[$p], true) ?>
				</td>
			</tr>
			<?php endif ?>
		<?php endforeach; ?>
		</tbody>
	</table>
</div>

<?php /*
<div>
	<?php foreach ($players as $i => $p) :
		if ($p != $player || !$game) :  ?>
	<h4 class="mt-3">
		<?= $i + 1 ?>. <?= draw_player_id($i) ?>
		<?php if ($winner === $p) : ?>
			<span class="badge text-bg-warning">WIN</span>
		<?php elseif ($turn === $p && !$winner) : ?>
			<div class="spinner-border spinner-border-sm text-secondary" role="status"></div>
		<?php endif ?>, Score: <?= $winner ? $player_scores[$p] : '?' ?> + <?= get_total_score($p) ?>
	</h4>
		<div class="input-group mb-3">
			<span class="input-group-text">Link</span>
			<input
				type="text"
				class="form-control"
				readonly 
				value="<?= isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https://' : 'http://' ?><?= $_SERVER['HTTP_HOST'] ?>?room=<?= $room ?>&player=<?= $p ?>">
			<button class="btn btn-outline-secondary" type="button"><i class="bi bi-share"></i> <span class="d-none d-sm-inline">Share</span></button>
			<button class="btn btn-outline-secondary" type="button"><i class="bi bi-clipboard"></i> <span class="d-none d-sm-inline">Copy</span></button>
			<button class="btn btn-outline-secondary" type="button"><i class="bi bi-box-arrow-up-right"></i> <span class="d-none d-sm-inline">Open</span></button>
		</div>
		
		<?php if ($winner) draw_cards_v3($player_cards[$p], true) ?>
	<?php endif; endforeach; ?>
</div>
<?php */ ?>