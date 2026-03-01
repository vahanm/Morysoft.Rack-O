<?php
	if (!$player)
		return;
?>
<form>
	<h2>
		<span>Room</span>
	</h2>
	<?php if ($room) : ?>
	<h6>You are the member of the room <?= to_did($room) ?></h6>
	<?php endif ?>
	<input type="hidden" name="player" value="<?= $player ?>" />
	
	<?php if ($room) : ?>
	<h6>You can invite your friend by sending invitation ID</h6>
	<div class="input-group mb-3">
		<input
			id="invitation_id"
			required
			minlength="36"
			maxlength="36"
			pattern="^[{]?[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}[}]?$"
			class="form-control"
			readonly
			value="<?= $room ?>" />
		<button
			class="btn btn-outline-secondary"
			type="button"
			onclick="shareInput('invitation_id')">
			<i class="bi bi-share"></i>
			<span class="d-none d-sm-inline">Share</span>
		</button>
		<button
			class="btn btn-outline-secondary"
			type="button"
			onclick="copyInput('invitation_id')">
			<i class="bi bi-clipboard"></i>
			<span class="d-none d-sm-inline">Copy</span>
		</button>
	</div>
	<h6>or invitation link</h6>
	<div class="input-group mb-3">
		<input
			id="invitation_link"
			required
			minlength="36"
			maxlength="36"
			pattern="^[{]?[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}[}]?$"
			class="form-control"
			readonly
			value="<?= get_base_url() ?>?invitation_id=<?= $room ?>" />
		<button
			class="btn btn-outline-secondary"
			type="button"
			onclick="shareInput('invitation_link', true)">
			<i class="bi bi-share"></i>
			<span class="d-none d-sm-inline">Share</span>
		</button>
		<button
			class="btn btn-outline-secondary"
			type="button"
			onclick="copyInput('invitation_link')">
			<i class="bi bi-clipboard"></i>
			<span class="d-none d-sm-inline">Copy</span>
		</button>
	</div>
	<h6>or leave it</h6>
	<button type="submit" name="action" value="leave" class="btn btn-danger">
		Leave Room
	</button>
	<?php else : ?>
	<h6>Create new room and invite players</h6>
	<button type="submit" name="action" value="new_room" class="btn btn-warning">
		Create a new Room
	</button>
	
	<h6>or enter to friend's room</h6>
	<div class="input-group mb-3">
		<input
			required
			minlength="36"
			maxlength="36"
			pattern="^[{]?[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}[}]?$"
			name="invitation_id"
			class="form-control"
			value="<?= $invitation_id ?>" />
		<button
			type="submit"
			name="action"
			value="join_room"
			class="btn btn-primary">Enter room</button>
	</div>
	<?php endif ?>
</form>
