<?php

if ($player) {
	return;
}

?>
<div class="container mt-5">
	<h1 class="text-center">Registration and Login</h1>

	<!-- Registration Form -->
	<div class="row mt-4">
		<div class="col-md-6 mx-auto">
			<h2>Register</h2>
			<form id="registration-form">
				<div class="mb-3">
					<label for="reg-email" class="form-label">Email:</label>
					<input type="email" class="form-control" id="reg-email" required>
				</div>
				<div class="mb-3">
					<label for="reg-password" class="form-label">Password:</label>
					<input type="password" class="form-control" id="reg-password" required>
				</div>
				<button type="submit" class="btn btn-primary">Register</button>
			</form>
		</div>
	</div>

	<!-- Login Form -->
	<div class="row mt-4">
		<div class="col-md-6 mx-auto">
			<h2>Login</h2>
			<form id="login-form">
				<div class="mb-3">
					<label for="login-email" class="form-label">Email:</label>
					<input type="email" class="form-control" id="login-email" required>
				</div>
				<div class="mb-3">
					<label for="login-password" class="form-label">Password:</label>
					<input type="password" class="form-control" id="login-password" required>
				</div>
				<button type="submit" class="btn btn-primary">Login</button>
			</form>
		</div>
	</div>
</div>
	
<script type="module">
	// Import the functions you need from the SDKs you need
	import { initializeApp } from "https://www.gstatic.com/firebasejs/10.2.0/firebase-app.js";
	import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.2.0/firebase-analytics.js";
	import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.2.0/firebase-database.js";
	import {
		getAuth,
		onAuthStateChanged,
		updateProfile,
		createUserWithEmailAndPassword,
		signInWithEmailAndPassword,
	} from "https://www.gstatic.com/firebasejs/10.2.0/firebase-auth.js";
	// TODO: Add SDKs for Firebase products that you want to use
	// https://firebase.google.com/docs/web/setup#available-libraries

	// Your web app's Firebase configuration
	// For Firebase JS SDK v7.20.0 and later, measurementId is optional
	const firebaseConfig = {
		apiKey: "AIzaSyAolpssoE4nkdtCkEOrYQN4Fu2eSrIGllI",
		authDomain: "rack-o.firebaseapp.com",
		projectId: "rack-o",
		storageBucket: "rack-o.appspot.com",
		messagingSenderId: "562308595902",
		appId: "1:562308595902:web:575ace075cf349a6aa1eef",
		measurementId: "G-PD6TCN0DZG",
		databaseURL: 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app',
	};

	// Initialize Firebase
	const app = initializeApp(firebaseConfig);
	const analytics = getAnalytics(app);
	const auth = getAuth();
	const user = auth.currentUser;
	
	function go_to(player, room = false, invitation_id = false) {
		let header = '/';
		
		if (player) {
			header += `?player=${player}`;
		
			if (room) {
				header += `&room=${room}`;
			}
		
			if (invitation_id) {
				header += `&invitation_id=${invitation_id}`;
			}
		}
		
		window.location = header;
	}
	
	onAuthStateChanged(auth, (user) => {
		if (user) {
			// User is signed in, see docs for a list of available properties
			// https://firebase.google.com/docs/reference/js/auth.user
			const uid = user.uid;
			
			console.log('onAuthStateChanged', user);
			
			go_to(uid, <?= $room ? "'$room'" : 'false' ?>, <?= $invitation_id ? "'$invitation_id'" : 'false' ?>);
		}
	});
	
	// Registration form
	const registrationForm = document.getElementById('registration-form');
	registrationForm.addEventListener('submit', (e) => {
		e.preventDefault();
		const email = document.getElementById('reg-email').value;
		const password = document.getElementById('reg-password').value;
		
		createUserWithEmailAndPassword(auth, email, password)
			.then((userCredential) => {
				// Registration successful
				console.log("Registration successful!", userCredential);
			})
			.catch((error) => {
				console.error("Registration error:", error.message);
				
				alert(error.message);
			});
	});

	// Login form
	const loginForm = document.getElementById('login-form');
	loginForm.addEventListener('submit', (e) => {
		e.preventDefault();
		const email = document.getElementById('login-email').value;
		const password = document.getElementById('login-password').value;

		signInWithEmailAndPassword(auth, email, password)
			.then((userCredential) => {
				// Login successful
				console.log("Login successful!", userCredential);
			})
			.catch((error) => {
				console.error("Login error:", error.message);
				
				alert(error.message);
			});
	});
	
	const db = getDatabase();
	const starCountRef = ref(db, 'rooms/' + '9A573BBF-452E-4208-9434-0E07C6555CD9');
	
	onValue(starCountRef, (snapshot) => {
	  const data = snapshot.val();
	  console.log(snapshot, data);
	});
</script>
