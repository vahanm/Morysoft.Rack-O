<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
	<title>Rack-O</title>
	<link rel="manifest" href="/manifest.json">
	<link
		href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css"
		rel="stylesheet" />
	<link
		href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css"
		rel="stylesheet"
		integrity="sha384-rbsA2VBKQhggwzxH7pPCaAqO46MgnOM80zW1RWuH61DGLwZJEdK2Kadq2F9CUG65"
		crossorigin="anonymous" />
	
	<link
		href="./app.css?0.10"
		rel="stylesheet" />
	
	<script src="https://knockoutjs.com/downloads/knockout-3.5.1.js"></script>
</head>
<body id="root">
	<?php
	function in( $name ) {
		require_once "./app-components/{$name}.php";
	}
	
	function js( $name, $type ) {
		?>
		<script <?= empty($type) ? '' : 'type="' . $type . '"' ?>>
		<?php require_once "./app-scripts/{$name}.js"; ?>
		</script>
		<?php
	}
	?>

	<?php in ( 'navbar' ) ?>
	<?php in ( 'login' ) ?>

	<div class="container">
		<?php in ( 'room' ) ?>
		<?php in ( 'game' ) ?>
		<?php in ( 'opponents' ) ?>
		<?php in ( 'history' ) ?>
		<?php in ( 'player' ) ?>
		<?php in ( 'mood' ) ?>
		<?php in ( 'rules' ) ?>
		<?php in ( 'rooms' ) ?>
		<?php in ( 'debug' ) ?>
	</div>
	
	<div id="firebaseui-auth-container"></div>
	
	<script
		src="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/js/bootstrap.bundle.min.js"
		integrity="sha384-kenU1KFdBIe4zVF0s0G1M5b4hcpxyD9F7jL+jjXkk+Q2h455rYXK/7HAuoJl+0I4"
		crossorigin="anonymous"></script>
	
	<?php js ( 'index', 'module' ) ?>
	
	<script>
	const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]')
	const popoverList = [...popoverTriggerList].map(popoverTriggerEl => new bootstrap.Popover(popoverTriggerEl))
	</script>
	
	
</body>
</html>
