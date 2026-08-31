import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './SSOConfiguration.css';

interface SSOConfigurationProps {
  onSSO?: (institutionId: string) => void;
}

const SSOConfiguration: React.FC<SSOConfigurationProps> = ({ onSSO }) => {
  const navigate = useNavigate();
  const [institutionId, setInstitutionId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState<string | null>(null);

  // Mock institution data (replace with real data from backend)
  const institutions = [
    { id: 'inst-001', name: 'University of Engineering', domain: 'engineering.edu' },
    { id: 'inst-002', name: 'Tech Corporation', domain: 'techcorp.com' },
    { id: 'inst-003', name: 'Manufacturing Institute', domain: 'mfg-inst.org' },
    { id: 'inst-004', name: 'Design Academy', domain: 'designacademy.edu' }
  ];

  const handleInstitutionSelect = (institutionId: string) => {
    setSelectedInstitution(institutionId);
    setInstitutionId(institutionId);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!institutionId) {
      setError('Please select or enter your institution');
      return;
    }

    setIsLoading(true);

    try {
      // Simulate SSO configuration (replace with real auth logic)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (onSSO) {
        onSSO(institutionId);
      } else {
        // Default behavior: initiate SSO flow
        localStorage.setItem('zylforge-sso-institution', institutionId);
        // In real implementation, this would redirect to the SSO provider
        console.log(`Initiating SSO for institution: ${institutionId}`);
        navigate('/auth/signin');
      }
    } catch (err) {
      setError('SSO configuration failed. Please contact your administrator.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToSignIn = () => {
    navigate('/auth/signin');
  };

  const handleManualEntry = () => {
    setSelectedInstitution(null);
  };

  return (
    <div className="sso-configuration-container">
      <div className="sso-configuration-card">
        <div className="sso-header">
          <div className="sso-icon">🏢</div>
          <h1>Sign in with SSO</h1>
          <p className="sso-subtitle">
            Select your institution to sign in with your organizational account
          </p>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <div className="institution-selection">
          <h3>Select your institution</h3>
          <div className="institution-list">
            {institutions.map(institution => (
              <button
                key={institution.id}
                className={`institution-option ${selectedInstitution === institution.id ? 'selected' : ''}`}
                onClick={() => handleInstitutionSelect(institution.id)}
              >
                <div className="institution-info">
                  <div className="institution-name">{institution.name}</div>
                  <div className="institution-domain">{institution.domain}</div>
                </div>
                {selectedInstitution === institution.id && (
                  <div className="selected-indicator">✓</div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="manual-entry-section">
          <button 
            className="manual-entry-button"
            onClick={handleManualEntry}
          >
            Or enter institution ID manually
          </button>
        </div>

        {selectedInstitution === null && (
          <form onSubmit={handleSubmit} className="sso-form">
            <div className="form-group">
              <label htmlFor="institutionId">Institution ID</label>
              <input
                type="text"
                id="institutionId"
                value={institutionId}
                onChange={(e) => setInstitutionId(e.target.value)}
                placeholder="Enter your institution ID"
                required
                disabled={isLoading}
              />
            </div>

            <button 
              type="submit" 
              className="sso-submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Configuring...' : 'Continue with SSO'}
            </button>
          </form>
        )}

        {selectedInstitution && (
          <button 
            className="sso-submit-button"
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? 'Configuring...' : 'Continue with SSO'}
          </button>
        )}

        <div className="sso-footer">
          <button 
            className="back-link"
            onClick={handleBackToSignIn}
          >
            ← Back to Sign In
          </button>
        </div>

        <div className="sso-help">
          <p>Don't see your institution? <a href="/help/sso" target="_blank">Contact your administrator</a></p>
        </div>
      </div>
    </div>
  );
};

export default SSOConfiguration;
