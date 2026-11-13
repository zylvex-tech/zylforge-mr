import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthentication } from '../contexts/AuthenticationContext';
import { getMedia } from '../assets/manifest';
import './SignIn.css';

interface SignInProps {
  onSignIn?: (credentials: { email: string; password: string }) => void;
  onSocialSignIn?: (provider: string) => void;
}

const SignIn: React.FC<SignInProps> = ({ onSignIn, onSocialSignIn }) => {
  const navigate = useNavigate();
  const { authentication, signIn, enterLocalMode, hostedIdentityConfigured } = useAuthentication();
  const hostedConfigured = hostedIdentityConfigured === true;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authentication.isAuthenticated || authentication.isLocalMode) {
      navigate('/app/engineering', { replace: true });
    }
  }, [authentication.isAuthenticated, authentication.isLocalMode, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (onSignIn) {
        await onSignIn({ email, password });
      } else {
        await signIn({ email, password });
      }
      navigate('/welcome');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignIn = (provider: string) => {
    if (onSocialSignIn) {
      onSocialSignIn(provider);
    } else {
      setError(`${provider} sign-in is not connected yet. Use email sign-in.`);
    }
  };

  const handleForgotPassword = () => {
    navigate('/auth/forgot-password');
  };

  const handleSignUp = () => {
    navigate('/auth/signup');
  };

  const handleSSO = () => {
    navigate('/auth/sso');
  };

  // Brand background from the media manifest (Step 4): the dark architectural
  // artwork under a readability overlay replaces the off-brand purple gradient.
  // The CSS gradient stays as the fallback for a missing slot.
  const authBg = getMedia('brand-auth-bg');
  const bgStyle =
    authBg && authBg.status !== 'missing'
      ? {
          backgroundImage: `linear-gradient(rgba(15, 17, 26, 0.72), rgba(15, 17, 26, 0.72)), url(${authBg.path})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : undefined;

  return (
    <div className="sign-in-container" style={bgStyle}>
      <div className="sign-in-card">
        <button type="button" className="auth-back-link" onClick={() => navigate(-1)}>
          ← Back to ZylForge
        </button>

        <div className="sign-in-header">
          <h1>Sign In to ZylForge</h1>
          <p className="sign-in-subtitle">Welcome back! Please enter your details.</p>
        </div>

        {!hostedConfigured && (
          <div className="auth-notice" role="status">
            Hosted sign-in isn’t configured in this build. ZylForge runs in{" "}
            <strong>Local Engineering Mode</strong> — no account is required to use the workbench.
          </div>
        )}

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="sign-in-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              disabled={isLoading || !hostedConfigured}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading || !hostedConfigured}
            />
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <button 
              type="button" 
              className="forgot-password-link"
              onClick={handleForgotPassword}
            >
              Forgot password?
            </button>
          </div>

          <button 
            type="submit" 
            className="sign-in-button"
            disabled={isLoading || !hostedConfigured}
          >
            {isLoading ? 'Signing in...' : 'Continue'}
          </button>
        </form>

        <button
          type="button"
          className="sign-in-button local-mode-button"
          onClick={() => {
            enterLocalMode();
            navigate('/app/engineering');
          }}
        >
          Continue in Local Engineering Mode
        </button>

        <div className="social-sign-in">
          <div className="divider">
            <span>Or continue with</span>
          </div>
          <div className="social-buttons">
            <button
              type="button"
              className="social-button google"
              disabled
              onClick={() => handleSocialSignIn('google')}
            >
              <span className="social-icon">G</span>
              <span>Google</span>
            </button>
            <button
              type="button"
              className="social-button github"
              disabled
              onClick={() => handleSocialSignIn('github')}
            >
              <span className="social-icon">GH</span>
              <span>GitHub</span>
            </button>
            <button
              type="button"
              className="social-button microsoft"
              disabled
              onClick={() => handleSocialSignIn('microsoft')}
            >
              <span className="social-icon">M</span>
              <span>Microsoft</span>
            </button>
          </div>
        </div>

        <div className="sso-section">
          <button 
            type="button"
            className="sso-button"
            onClick={handleSSO}
            disabled
          >
            <span className="sso-icon">🏢</span>
            <span>Sign in with SSO</span>
          </button>
        </div>

        <div className="sign-in-footer">
          <p>Don't have an account? <button onClick={handleSignUp} className="sign-up-link">Sign up</button></p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
