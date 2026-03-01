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
        <div className="container" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '80vh'
        }}>
            <div className="glass-panel" style={{
                padding: '3rem',
                maxWidth: '450px',
                width: '100%',
                textAlign: 'center',
                boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
            }}>
                <h1 style={{
                    marginBottom: '0.5rem',
                    fontWeight: 800,
                    letterSpacing: '-1px',
                    background: 'linear-gradient(135deg, #6c5ce7, #00d2d3)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontFamily: 'Outfit'
                }}>
                    {isRegistering ? 'JOIN THE GAME' : 'WELCOME BACK'}
                </h1>
                <p style={{ opacity: 0.6, marginBottom: '2.5rem', fontSize: '0.9rem' }}>
                    {isRegistering
                        ? 'Create an account to start playing Rack-O online.'
                        : 'Login to access your rooms and current games.'}
                </p>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                    <div style={{ textAlign: 'left' }}>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.5, marginBottom: '0.5rem', display: 'block', textTransform: 'uppercase' }}>
                            Email Address
                        </label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            style={{
                                width: '100%',
                                padding: '0.8rem 1rem',
                                borderRadius: '8px',
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid var(--glass-border)',
                                color: 'white',
                                outline: 'none',
                                transition: 'border-color 0.3s'
                            }}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{ textAlign: 'left' }}>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.5, marginBottom: '0.5rem', display: 'block', textTransform: 'uppercase' }}>
                            Password
                        </label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            style={{
                                width: '100%',
                                padding: '0.8rem 1rem',
                                borderRadius: '8px',
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid var(--glass-border)',
                                color: 'white',
                                outline: 'none',
                                transition: 'border-color 0.3s'
                            }}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <div style={{
                            color: '#ff7675',
                            fontSize: '0.8rem',
                            background: 'rgba(255,118,117,0.1)',
                            padding: '0.5rem',
                            borderRadius: '6px',
                            border: '1px solid rgba(255,118,117,0.2)'
                        }}>
                            {error}
                        </div>
                    )}

                    <button
                        className="btn-premium btn-primary"
                        style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        ) : (
                            isRegistering ? 'CREATE ACCOUNT' : 'LOGIN TO PLAY'
                        )}
                    </button>
                </form>

                <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--glass-border)' }}>
                    <button
                        className="btn-premium btn-secondary"
                        style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem' }}
                        onClick={() => setIsRegistering(!isRegistering)}
                    >
                        {isRegistering ? 'ALREADY HAVE AN ACCOUNT? LOGIN' : 'NEW PLAYER? REGISTER HERE'}
                    </button>
                </div>
            </div>

            <p style={{ fontSize: '0.75rem', marginTop: '2rem', opacity: 0.3, letterSpacing: '1px' }}>
                SECURE AUTHENTICATION POWERED BY FIREBASE
            </p>
        </div>
    );
};

export default LoginView;
