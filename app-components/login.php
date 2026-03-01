
<!-- ko if: view() === 'login' -->
<div class="container mt-5" data-bind="">
	<h1 class="text-center">Registration and Login</h1>

	<!-- Registration Form -->
	<div class="row mt-4">
		<div class="col-md-6 mx-auto">
			<h2>Register</h2>
			<form id="registration-form">
				<div class="mb-3">
					<label for="reg-email" class="form-label">Email:</label>
					<input type="email" class="form-control" id="reg-email" required="">
				</div>
				<div class="mb-3">
					<label for="reg-password" class="form-label">Password:</label>
					<input type="password" class="form-control" id="reg-password" required="">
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
					<input type="email" class="form-control" id="login-email" required="">
				</div>
				<div class="mb-3">
					<label for="login-password" class="form-label">Password:</label>
					<input type="password" class="form-control" id="login-password" required="">
				</div>
				<button type="submit" class="btn btn-primary">Login</button>
			</form>
		</div>
	</div>
</div>
<!-- /ko -->
