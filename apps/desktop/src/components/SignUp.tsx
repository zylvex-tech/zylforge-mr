import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './SignUp.css';

interface SignUpProps {
  onSignUp?: (credentials: { email: string; password: string; displayName: string }) => void;
  onSocialSignUp?: (provider: string) => void;
}

const SignUp: React.FC<SignUpProps> = ({ onSignUp, onSocialSignUp }) => {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!agreeToTerms) {
      setError('You must agree to the terms and conditions');
      return;
    }

    setIsLoading(true);

    try {
      // Simulate registration (replace with real auth logic)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (onSignUp) {
        onSignUp({ email, password, displayName });
      } else {
        // Default behavior: store auth state and navigate to verification
        localStorage.setItem('zylforge-pending-auth', JSON.stringify({ 
          email,
          displayName,
          timestamp: Date.now() 
        }));
        navigate('/auth/verify-email');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignUp = (provider: string) => {
    if (onSocialSignUp) {
      onSocialSignUp(provider);
    } else {
      // Simulate social auth (replace with real OAuth flow)
      console.log(`Social sign up with ${provider}`);
      localStorage.setItem('zylforge-auth', JSON.stringify({ 
        isAuthenticated: true, 
        provider,
        timestamp: Date.now() 
      }));
      navigate('/app/workspace');
    }
  };

  const handleSignIn = () => {
    navigate('/auth/signin');
  };

  return (
    <div className="sign-up-container">
      <div className="sign-up-card">
        <div className="sign-up-header">
          <h1>Create Account</h1>
          <p className="sign-up-subtitle">Join ZylForge and start engineering</p>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="sign-up-form">
          <div className="form-group">
            <label htmlFor="displayName">Display Name</label>
            <input
              type="text"
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your name"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              required
              disabled={isLoading}
              minLength={8}
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
              disabled={isLoading}
              minLength={8}
            />
          </div>

          <div className="terms-agreement">
            <label className="terms-checkbox">
              <input
                type="checkbox"
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
                required
              />
              <span>
                I agree to the <a href="/help/terms" target="_blank">Terms of Service</a> and <a href="/help/privacy" target="_blank">Privacy Policy</a>
              </span>
            </label>
          </div>

          <button 
            type="submit" 
            className="sign-up-button"
            disabled={isLoading}
          >
            {isLoading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="social-sign-up">
          <div className="divider">
            <span>Or sign up with</span>
          </div>
          <div className="social-buttons">
            <button
              type="button"
              className="social-button google"
              onClick={() => handleSocialSignUp('google')}
            >
              <span className="social-icon">G</span>
              <span>Google</span>
            </button>
            <button
              type="button"
              className="social-button github"
              onClick={() => handleSocialSignUp('github')}
            >
              <span className="social-icon">GH</span>
              <span>GitHub</span>
            </button>
            <button
              type="button"
              className="social-button microsoft"
              onClick={() => handleSocialSignUp('microsoft')}
            >
              <span className="social-icon">M</span>
              <span>Microsoft</span>
            </button>
          </div>
        </div>

        <div className="sign-up-footer">
          <p>Already have an account? <button onClick={handleSignIn} className="sign-in-link">Sign in</button></p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
