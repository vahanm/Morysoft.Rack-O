<div data-bind="if: rooms() && view() === 'rooms'">
	<div>
		Create a new Room
    	<button type="submit" name="action" value="new_room" class="btn btn-success">
    		New Room
    	</button>
		
		Or join to existing
		<form class="d-flex">
			<input
				class="form-control me-2"
				type="text"
				placeholder="Invitation ID"
				aria-label="Enter room"
				required="required"
				minlength="36"
				maxlength="36"
				data-pattern="/^[{]?[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}[}]?$/i"
				name="invitation_id" />
				
			<button
				class="btn btn-outline-success"
				type="submit"
				name="action"
				value="join_room">Join</button>
		</form>
	</div>
	
	<div class="rooms row" role="grid" data-bind="foreach: rooms()">
		<!-- <button data-bind="using: ({ roomId: roomId, ...rooms()[roomId] }), click: () => setPlayerEmojy(code)">
			<h6 data-bind="text: roomId"></h6>
		</button> -->
		
		<div class="col-sm-6 mb-3 mb-sm-0">
			<div class="card" data-bind="css: { 'border-primary': $parent.roomId() === roomId }">
				<div class="card-body">
					<h5 class="card-title" data-bind="text: roomId"></h5>
					
					<p class="card-text">
						Players: <strong data-bind="text: playersCount"></strong> <span data-bind="visible: isOpen" class="btn btn-success btn-sm">Open</span>
					</p>
					<p class="card-text">
						Games: <strong data-bind="text: playedGamesCount"></strong>
					</p>
					<p class="card-text">
						Sets: <strong data-bind="text: playedSetsCount"></strong>
					</p>
					<p class="card-text" data-bind="with: $root.playerProfiles()[organizer]">
						Organizer: <strong data-bind="text: $parent.organizer === $root.playerId() ? 'ME' : organizer"></strong>
					</p>
					<p class="card-text" data-bind="with: $root.playerProfiles()[turn]">
						Turn: <strong data-bind="text: $parent.turn === $root.playerId() ? 'ME' : $parent.turn"></strong>
					</p>
					<p class="card-text" data-bind="with: settings">
                        <!-- ko if: show_closed_cards -->
                        <span class="badge text-bg-secondary">Closed cards</span>
                        <!-- /ko -->
						
                        <!-- ko if: show_new_card -->
                        <span class="badge text-bg-secondary">New card</span>
                        <!-- /ko -->
						
                        <!-- ko if: show_open_cards -->
                        <span class="badge text-bg-secondary">Open cards</span>
                        <!-- /ko -->
						
                        <!-- ko if: show_player_cards -->
                        <span class="badge text-bg-secondary">Player cards</span>
                        <!-- /ko -->
						
                        <!-- ko if: show_player_score -->
                        <span class="badge text-bg-secondary">Opponent score</span>
                        <!-- /ko -->
					</p>
					
					<button class="btn btn-primary" data-bind="text: $parent.roomId() === roomId ? 'Playing' : 'Play', enable: $parent.roomId() !== roomId, click: select"></button>
				</div>
			</div>
		</div>
	</div>
</div>
