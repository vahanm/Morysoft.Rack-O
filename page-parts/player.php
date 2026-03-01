<h4 class="mt-3">Player: #<?= to_did($player) ?></h4>
<form>
	<?php if ($room) : ?>
	<input type="hidden" name="room" value="<?= $room ?>" />
	<?php endif ?>
	
	<?php if ($invitation_id) : ?>
	<input type="hidden" name="invitation_id" value="<?= $invitation_id ?>" />
	<?php endif ?>
	
	<div class="input-group mb-3">
		<input
			type="text"
			required
			minlength="3"
			maxlength="15"
			pattern="^[a-zA-Z]+[a-zA-Z0-9 -_]*[a-zA-Z0-9]$"
			name="player_name"
			value="<?= esc_attr($player_name) ?>"
			class="form-control" />
	
	<?php if ($player) : ?>
		<input type="hidden" name="player" value="<?= $player ?>" />
		
		<button type="submit" name="action" value="update_player" class="btn btn-danger">
			Update
		</button>
	<?php else : ?>
		<button type="submit" name="action" value="new_player" class="btn btn-warning">
			Register
		</button>
	<?php endif ?>
	</div>
</form>
