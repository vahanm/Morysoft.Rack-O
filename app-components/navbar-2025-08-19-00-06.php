<nav class="navbar navbar-expand-lg bg-body-tertiary">
	<div class="container-fluid">
		<a class="navbar-brand" href="#">Rack-O Online</a>
		
		<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
			<span class="navbar-toggler-icon"></span>
		</button>
		
		<div class="collapse navbar-collapse" id="navbarSupportedContent">
		  <ul class="navbar-nav me-auto mb-2 mb-lg-0">
		  
			<li class="nav-item">
			  <a class="nav-link" href="#" data-bind="css: { active: view() === 'home' }, click: () => view('home')">Home</a>
			</li>
			
			<li class="nav-item">
			  <a class="nav-link" href="#" data-bind="css: { active: view() === 'game' }, click: () => view('game')">Game</a>
			</li>
			
			<li class="nav-item" data-bind="if: rooms()">
			  <a class="nav-link" href="#" data-bind="css: { active: view() === 'rooms' }, click: () => view('rooms')">Rooms</a>
			</li>
		  
			<li class="nav-item" data-bind="if: room()">
			  <a class="nav-link" href="#" data-bind="css: { active: view() === 'history' }, click: () => view('history')">History</a>
			</li>
			
			<li class="nav-item">
			  <a class="nav-link" href="#" data-bind="css: { active: view() === 'rules' }, click: () => view('rules')">Rules</a>
			</li>
			
			
			<!-- <li class="nav-item dropdown">
			  <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
				Dropdown
			  </a>
			  <ul class="dropdown-menu">
				<li><a class="dropdown-item" href="#">Action</a></li>
				<li><a class="dropdown-item" href="#">Another action</a></li>
				<li><hr class="dropdown-divider"></li>
				<li><a class="dropdown-item" href="#">Something else here</a></li>
			  </ul>
			</li> -->
			
			<li class="nav-item">
			  <a class="nav-link disabled" aria-disabled="true">Play the classic card game of Rack-O with other players online!</a>
			</li>
		  </ul>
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
	</div>
</nav>
