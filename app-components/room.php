<?php /* <div data-bind="if: roomId() && (view() === 'rooms' || view() === 'game')"> */ ?>

<!-- ko if: room() -->
<div class="card">
	<div class="card-body">
		<h2 class="card-title">
			<span>Room</span>
		</h2>
		
		<h6 class="card-text">You are the member of the room <b data-bind="text: roomId()"></b>.</h6>
		
		<p class="card-text" data-bind="with: room().settings">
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
		
		<div data-bind="if: !game()">
			<h6>You can invite your friend by sending invitation ID</h6>
						
			<div class="input-group mb-3">
				<input
					class="form-control"
					readonly
					data-bind="value: roomId()" />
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
		</div>
		
		<div class="">
			<button class="btn btn-primary" data-bind="visible: view() !== 'game', click: room().select">
				Play
			</button>
			
			<button class="btn btn-warning" data-bind="click: room().exit">
				Exit
			</button>
			
			<button type="submit" name="action" value="leave" class="btn btn-danger">
				Leave Room
			</button>
		</div>
	</div>
</div>
<!-- /ko -->
