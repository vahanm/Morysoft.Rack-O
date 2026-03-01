<nav class="navbar navbar-expand-lg bg-body-tertiary">
	<div class="container-fluid">
		<a class="navbar-brand"
			href="#"
			title="Play the classic card game of Rack-O with other players online!">
			Rack-O Online
		</a>
	</div>
</nav>

<ul class="nav nav-tabs">
  
	<!-- <li class="nav-item">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'home' }, click: () => view('home')">Home</a>
	</li> -->
	
	<!-- ko if: rooms() -->
	<li class="nav-item" data-bind="">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'rooms' }, click: () => view('rooms')">Rooms</a>
	</li>
	<!-- /ko -->
	
	<!-- ko if: room() -->
	<li class="nav-item">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'game' }, click: () => view('game')">Game</a>
	</li>
	<!-- /ko -->
	
	<!-- ko if: room() -->
	<li class="nav-item" data-bind="">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'history' }, click: () => view('history')">History</a>
	</li>
	<!-- /ko -->
	
	<!-- ko if: playerProfile() -->
	<li class="nav-item" data-bind="">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'profile' }, click: () => view('profile')">
		
		<span data-bind="if: playerEmoji()">
			<img
				class="single-emoji"
				data-bind="attr: { alt: playerEmoji().code, src: playerEmoji().src }"
				/>
		</span>
		
		Profile
	  </a>
	</li>
	<!-- /ko -->
	
	<!-- ko ifnot: playerProfile() -->
	<li class="nav-item" data-bind="">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'login' }, click: () => view('login')">Login</a>
	</li>
	<!-- /ko -->
	
	<li class="nav-item">
	  <a class="nav-link" href="#" data-bind="css: { active: view() === 'rules' }, click: () => view('rules')">Rules</a>
	</li>
	
	<li class="nav-item">

		<!-- Button trigger modal -->
		<button type="button"
			class="btn btn-primary btn-sm"
			data-bs-toggle="modal"
			data-bs-target="#debugModal">
			Debug
		</button>

	</li>
	
</ul>
