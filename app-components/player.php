<!-- ko if: view() === 'profile' -->
<div data-bind="if: player()">
	<h4 class="mt-3">Player: #<span data-bind="text: playerId()"></span></h4>
	
	<div class="input-group mb-3">
		<input
			type="text"
			required
			minlength="3"
			maxlength="15"
			pattern="^[a-zA-Z]+[a-zA-Z0-9 -_]*[a-zA-Z0-9]$"
			name="player_name"
			data-bind="attr: { value: player().displayName }"
			class="form-control" />
		
		<button type="submit" name="action" value="update_player" class="btn btn-danger">
			Update
		</button>
	</div>
</div>
<!-- /ko -->
