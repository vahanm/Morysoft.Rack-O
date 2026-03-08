import React, { useState } from 'react';

const LoginView = ({ login, register, loading, error }) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) return;

        try {
            if (isRegistering) {
                await register(email, password);
            } else {
                await login(email, password);
            }
        } catch (err) {
            console.error('Auth error', err);
        }
    };

    return (
        <div className="container login-container">
            <div className="glass-panel login-card">
                <h1 className="login-title">
                    {isRegistering ? 'JOIN THE GAME' : 'WELCOME BACK'}
                </h1>
                <p className="login-subtitle">
                    {isRegistering
                        ? 'Create an account to start playing Rack-O online.'
                        : 'Login to access your rooms and current games.'}
                </p>

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-field">
                        <label className="form-label">
                            Email Address
                        </label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            className="form-input-login"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label className="form-label">
                            Password
                        </label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            className="form-input-login"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    <button
                        className="btn-premium btn-primary btn-auth-main"
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        ) : (
                            isRegistering ? 'CREATE ACCOUNT' : 'LOGIN TO PLAY'
                        )}
                    </button>
                </form>

                <div className="auth-toggle-section">
                    <button
                        className="btn-premium btn-secondary btn-auth-toggle"
                        onClick={() => setIsRegistering(!isRegistering)}
                    >
                        {isRegistering ? 'ALREADY HAVE AN ACCOUNT? LOGIN' : 'NEW PLAYER? REGISTER HERE'}
                    </button>
                </div>
            </div>

            <p className="auth-footer-note">
                SECURE AUTHENTICATION POWERED BY FIREBASE
            </p>
        </div>
    );
};

export default LoginView;
