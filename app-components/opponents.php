<div data-bind="if: room() && view() === 'game'">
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
			<tbody data-bind="foreach: opponents">
				<tr>
					<th data-bind="text: index"></th>
					<td>
						<span data-bind="if: emoji">
							<img
								class="single-emoji"
								data-bind="attr: { alt: emoji.code, src: emoji.src }"
								/>
						</span>
						<span data-bind="text: name"></span>
						<span data-bind="visible: playerId === $parent.playerId()" class="badge text-bg-info">ME</span>
						<div
							data-bind="visible: $root.game() && !$root.winner() && playerId === $root.game().turn"
							class="spinner-grow spinner-grow-sm text-danger"
							role="status"></div>
					</td>
					<td>
						<span data-bind="text: $root.winner() || playerId === $parent.playerId() || $root.room().settings.show_player_score ? currentScore : '?'"></span>
						<span data-bind="visible: playerId === $parent.winner()" class="badge text-bg-warning">WIN</span>
					</td>
					<td data-bind="text: totalScore || '---'"></td>
				</tr>
				<tr data-bind="if: $parent.winner() && cards /*&& playerId !== $parent.playerId()*/">
					<td colspan="4">
	
						<div class="o-cards-wrapper o-cards-mini" role="group" data-bind="foreach: cards">
							
							<div
								class="o-card"
								name="selected_card"
								data-bind="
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
					
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</div>
