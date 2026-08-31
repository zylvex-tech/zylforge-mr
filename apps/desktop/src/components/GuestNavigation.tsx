import React from 'react';
import { useNavigate } from 'react-router-dom';
import markUrl from '../assets/zylforge-mark.svg';

const GuestNavigation: React.FC = () => {
  const navigate = useNavigate();

  const handleTryDemo = () => {
    navigate('/app/workspace?mode=demo');
  };

  const handleSignIn = () => {
    navigate('/auth/signin');
  };

  const handleSignUp = () => {
    navigate('/auth/signup');
  };

  const handleHelp = () => {
    navigate('/help');
  };

  return (
    <nav className="guest-navigation">
      <div className="guest-nav-container">
        <div className="guest-nav-brand">
          <img className="brand-logo" src={markUrl} alt="" aria-hidden="true" />
          <span className="brand-name">ZylForge</span>
        </div>

        <div className="guest-nav-links">
          <button className="guest-nav-link" onClick={handleHelp}>
            Help
          </button>
          <button className="guest-nav-link" onClick={handleTryDemo}>
            Try Demo
          </button>
          <button className="guest-nav-link" onClick={handleSignIn}>
            Sign In
          </button>
          <button className="guest-nav-button primary" onClick={handleSignUp}>
            Sign Up
          </button>
        </div>
      </div>
    </nav>
  );
};

export default GuestNavigation;
