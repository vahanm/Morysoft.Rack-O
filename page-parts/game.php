<form>
	<input type="hidden" name="room" value="<?= $room ?>" />
	<input type="hidden" name="player" value="<?= $player ?>" />
	
	<?php if ($state) : ?>
	<h2 class="mt-3">Game</h2>
	
	<button
		type="submit"
		name="action"
		value="new_game"
		class="btn btn-success"
		<?php if (!(
			$winner && $my_turn || !$game && count($players) > 1
			)) echo 'disabled' ?>>New Game</button>
	<?php endif ?>
	
	<?php if ($game) : ?>
	<h2 class="mt-3">
		Table <small class="text-body-secondary">(Available cards 1 - <?= get_cards_count($players) ?>)</small>
	</h2>
	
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
			Me <?php if (isset($profile['player_emoji'])) draw_emoji($profile['player_emoji']); ?>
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
	<?php endif ?>
	
</form>
