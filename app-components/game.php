<div data-bind="if: game() && view() === 'game'">
	<h2 class="mt-3">Game</h2>
	
	<button
		type="button"
		name="action"
		value="new_game"
		class="btn btn-success"
		data-bind="click: doAction, enable: winner() && isMyTurn() || !game() && playersCount() > 1">
		<span>New Game</span>
	</button>
	
	<button
		type="button"
		name="action"
		value="new_set"
		class="btn btn-danger"
		data-bind="click: doAction, enable: winner() && isMyTurn()">
		<span>New Set</span>
	</button>
	
	<h2 class="mt-3">
		Table <small class="text-body-secondary">(cards 1..<span data-bind="text: cardsCount"></span>)</small>
	</h2>
	
	<button
		class="btn btn-lg"
		data-bind="html: (game().new_card ? '<del>' : '') + game().open_cards[0], css: { 'btn-outline-secondary': !( isMyTurn() && !game().new_card ), 'btn-primary': isMyTurn() && !game().new_card }"
		disabled></button>
	
	<!-- ko if: game().new_card -->
	<button
		class="btn btn-lg"
		data-bind="text: game().new_card ? (isMyTurn() || roomSettings().show_new_card ? game().new_card : '??') : '--', css: { 'btn-outline-secondary': !( isMyTurn() && game().new_card ), 'btn-success': isMyTurn() && game().new_card }"
		disabled></button>
	<!-- /ko -->

	<!-- ko if: !(winner() || game().new_card || !isMyTurn()) -->
	<button
		type="submit" 
		class="btn btn-lg btn-outline-info" 
		name="action" 
		value="new_card"
		data-bind="click: doAction, enable: !(winner() || game().new_card || !isMyTurn())"
		disabled>New card (<span data-bind="text: game().closed_cards?.length || '∞'"></span>)</button>
	<!-- /ko -->

	<!-- ko if: !(winner() || !game().new_card || !isMyTurn()) -->
	<button
		type="submit" 
		class="btn btn-lg btn-outline-warning" 
		name="selected_card" 
		value="-1"
		data-bind="click: doAction, enable: !(winner() || !game().new_card || !isMyTurn())"
		disabled>SKIP</button>
	<!-- /ko -->
	
	<!-- ko if: game().open_cards && (winner() || roomSettings().show_open_cards) -->
	<div data-bind="">
		<h4 class="mt-3">Open cards</h4>
		<div class="btn-group -vertical -btn-group-lg -ms-1" role="group" data-bind="foreach: game().open_cards">
			
			<button
				type="submit"
				class="btn btn-outline-primary"
				disabled
				data-bind="text: $data"
				></button>
				
		</div>
	</div>
	<!-- /ko -->
	
	<!-- ko if: game().closed_cards && (winner() || roomSettings().show_closed_cards) -->
	<div data-bind="">
		<h4 class="mt-3">Closed cards</h4>
		<div class="btn-group -vertical -btn-group-lg -ms-1" role="group" data-bind="foreach: game().closed_cards">
				
			<button
				type="submit"
				class="btn btn-outline-primary"
				disabled
				data-bind="text: $data"
				></button>
				
		</div>
	</div>
	<!-- /ko -->
		
	<h2 class="mt-3">
		<span class="position-relative">
			Me
			 
			<span
				data-bind="visible: winner() === playerId()"
				class="badge text-bg-success">WIN</span>
			<span
				data-bind="visible: winner() && winner() !== playerId()"
				class="badge text-bg-danger">LOSE</span>
			<div
				data-bind="visible: !winner() && isMyTurn()"
				class="spinner-grow spinner-grow-sm text-danger" role="status"></div>
		</span>,
		Score: <span data-bind="text: playerScores()[playerId()]"></span>, <span>---</span>
	</h2>
	
	<!-- <div class="o-cards-wrapper" role="group" data-bind="foreach: myCards()">
		
		<button
			type="button"
			class="o-card position-relative btn --btn-lg"
			name="selected_card"
			data-bind="click: doAction, value: index, enable: $parent.isMyTurn() && !$parent.winner(), css: { 'btn-outline-primary': sequence === 0, 'btn-primary': sequence === 1, 'btn-info': sequence === 2 }"
			>
				<span
					class="position-absolute top-0 start-50 translate-middle badge rounded-pill"
					data-bind="text: score, css: { 'bg-success': isCorrect, 'bg-secondary': !isCorrect }"></span>
				<span class="fs-4" data-bind="text: number"></span>
				
			</button>
		
	</div> -->
	
	<div class="o-cards-wrapper" role="group" data-bind="class: `o-cards-${skin()}`, foreach: myCards()">
		
		<div
			class="o-card"
			name="selected_card"
			data-action-name="selected_card"
			data-bind="
				attr: {
					'data-action-value': index,
					'data-action-disabled': !$root.isMyTurn() || $root.winner(),
				},
				click: doAction,
				value: index,
				css: {
					'disabled': !$root.isMyTurn() || $root.winner(),
					'o-card-normal': sequence === 0,
					'o-card-sequence': sequence !== 0,
					'o-card-sequence-odd': sequence === 1,
					'o-card-sequence-even': sequence === 2,
					'o-card-correct': isCorrect
				},
				class: `o-card-${$index() + 1}`
			"
			>
				<div
					class="o-card-badge"
					data-bind="text: score"></div>
				<div
					class="o-card-value"
					data-bind="text: number"></div>
		</div>
		
	</div>
	
	<div class="btn-group" data-bind="foreach: skins()">
		<button data-bind="click: () => updateProfile('skin', $data), css: { 'active': $root.skin() === $data }, text: $data" class="btn btn-primary"></button>
	</div>
</div>
