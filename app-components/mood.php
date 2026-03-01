<div data-bind="if: playerProfile() && view() === 'profile'">
	<h2>Mood</h2>
	
	<div aria-label="Emoji picker" class="emoji-picker" role="grid" data-bind="foreach: emoji">
		<button
			name="player_emojy"
			data-bind="click: () => updateProfile('player_emoji', code), attr: { value: code }"
			>
			<img data-bind="attr: { alt: code, src: src }" />
		</button>
	</div>
</div>
