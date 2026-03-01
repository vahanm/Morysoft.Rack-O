<?php

if (!$player) {
	return;
}

?>

<style>
.emoji-picker {
	display: flex;
    flex-wrap: wrap;
}

.emoji-picker > button {
	border: none;
	background: none;
}

.emoji-picker > button:hover {
	border-radius: 3px;
	background: gray;
}

.emoji-picker > button > img {
	display: block;
}

</style>

<h2>Mood</h2>

<form aria-label="Emoji picker" class="emoji-picker" role="grid">
	<input type="hidden" name="room" value="<?= $room ?>" />
	<input type="hidden" name="player" value="<?= $player ?>" />
	<input type="hidden" name="action" value="set_player_emoji" />
	
	<?php foreach (read_file('emoji') as $emoji) : ?>
	<button name="player_emojy" value="<?= $emoji['code'] ?>">
		<img alt="<?= $emoji['code'] ?>" src="<?= $emoji['src'] ?>" />
	</button>
	<?php endforeach ?>
</form>
