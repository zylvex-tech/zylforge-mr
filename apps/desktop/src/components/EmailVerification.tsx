import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './EmailVerification.css';

interface EmailVerificationProps {
  onVerify?: (code: string) => void;
  onResend?: () => void;
}

const EmailVerification: React.FC<EmailVerificationProps> = ({ onVerify, onResend }) => {
  const navigate = useNavigate();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Get pending auth data
  const pendingAuth = JSON.parse(localStorage.getItem('zylforge-pending-auth') || '{}');

  useEffect(() => {
    // Countdown for resend
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value[0];
    }

    if (!/^\d*$/.test(value)) {
      return;
    }

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`) as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`) as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (/^\d+$/.test(pastedData)) {
      const newCode = pastedData.split('').concat(Array(6 - pastedData.length).fill(''));
      setCode(newCode);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setIsLoading(true);

    try {
      // Simulate verification (replace with real auth logic)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (onVerify) {
        onVerify(fullCode);
      } else {
        // Default behavior: verify and create account
        localStorage.setItem('zylforge-auth', JSON.stringify({ 
          isAuthenticated: true, 
          email: pendingAuth.email,
          displayName: pendingAuth.displayName,
          timestamp: Date.now() 
        }));
        localStorage.removeItem('zylforge-pending-auth');
        navigate('/app/workspace');
      }
    } catch (err) {
      setError('Invalid verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    setCanResend(false);
    setCountdown(60);

    try {
      // Simulate resend (replace with real auth logic)
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (onResend) {
        onResend();
      }
    } catch (err) {
      setError('Failed to resend verification code');
    }
  };

  const handleBack = () => {
    navigate('/auth/signup');
  };

  return (
    <div className="email-verification-container">
      <div className="email-verification-card">
        <div className="verification-header">
          <div className="email-icon">📧</div>
          <h1>Verify your email</h1>
          <p className="verification-subtitle">
            We've sent a 6-digit verification code to <strong>{pendingAuth.email || 'your email'}</strong>
          </p>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="verification-form">
          <div className="code-inputs">
            {code.map((digit, index) => (
              <input
                key={index}
                id={`code-${index}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="code-input"
                required
                disabled={isLoading}
              />
            ))}
          </div>

          <button 
            type="submit" 
            className="verify-button"
            disabled={isLoading}
          >
            {isLoading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <div className="resend-section">
          <p className="resend-text">
            Didn't receive the code?{' '}
            <button 
              className="resend-link"
              onClick={handleResend}
              disabled={!canResend}
            >
              {canResend ? 'Resend' : `Resend in ${countdown}s`}
            </button>
          </p>
        </div>

        <div className="verification-footer">
          <button 
            className="back-link"
            onClick={handleBack}
          >
            ← Back to Sign Up
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
