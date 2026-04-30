import { useState } from 'react';
import { login, register } from './api/auth.js';

export default function AuthForms({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let data;
      if (mode === 'login') {
        data = await login({ email, password });
      } else {
        data = await register({ email, password, name });
      }
      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
        <p>{mode === 'login' ? 'Sign in to access your dashboard' : 'Join JobIQ to track your career progress'}</p>
      </div>

      {error && (
        <div className="error-card" style={{ marginBottom: 16 }}>
          <div className="error-card-icon">⚠️</div>
          <div className="error-card-msg">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        {mode === 'register' && (
          <div className="input-group">
            <label>Name</label>
            <input 
              type="text" 
              placeholder="John Doe" 
              value={name} 
              onChange={e => setName(e.target.value)} 
            />
          </div>
        )}
        <div className="input-group">
          <label>Email Address</label>
          <input 
            type="email" 
            placeholder="name@example.com" 
            required 
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label>Password</label>
          <input 
            type="password" 
            placeholder="••••••••" 
            required 
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="analyze-btn" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
          {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
        </button>
      </form>

      <div className="auth-footer">
        {mode === 'login' ? (
          <p>Don't have an account? <button onClick={() => setMode('register')}>Sign Up</button></p>
        ) : (
          <p>Already have an account? <button onClick={() => setMode('login')}>Sign In</button></p>
        )}
      </div>
    </div>
  );
}
