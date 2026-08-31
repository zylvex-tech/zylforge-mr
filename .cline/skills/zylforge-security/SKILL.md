# ZylForge Security Skill

**Purpose:** Implement and maintain ZylForge security practices, data protection, and access control.

## Security Principles

**Offline-First:**
- Core functionality works without cloud dependency
- Local data storage by default
- Encrypted local storage
- Secure local processing

**Local-First:**
- Data stored locally by default
- Cloud sync optional
- User controls data location
- Privacy by design

**Encrypted:**
- Data encrypted at rest
- Data encrypted in transit
- Secure key storage
- API key management

**Authenticated:**
- All access authenticated
- Strong authentication methods
- Session management
- Token security

**Authorized:**
- Role-based access control
- Scope-based permissions
- Resource-level permissions
- Permission auditing

## Security Measures

**Authentication:**
- Strong password policies
- Multi-factor authentication (optional)
- SSO support (Entra ID, Auth0, custom)
- Session management
- Token refresh

**Authorization:**
- RBAC (Role-Based Access Control)
- Scope-based permissions
- Resource-level permissions
- Permission checks
- Permission auditing

**Data Protection:**
- Encryption at rest (local storage)
- Encryption in transit (HTTPS, TLS)
- Secure key storage (keychain, secure storage)
- API key management (environment variables)
- Data minimization

**Input Validation:**
- All user input validated
- Sanitization of user input
- SQL injection prevention
- XSS prevention
- CSRF protection

**Audit Logging:**
- Access logging
- Change logging
- Security event logging
- Audit trail
- Log retention

## Security Architecture

**Current State:**
- No authentication system
- No authorization system
- No encryption implemented
- No audit logging

**Planned State:**
- Authentication system (Entra ID or custom)
- Authorization system (RBAC)
- Encryption at rest and in transit
- Secure key storage
- Audit logging
- Security monitoring

## Security Best Practices

**API Keys:**
- Never commit API keys to Git
- Use environment variables
- Use secure storage (keychain)
- Rotate keys regularly
- Revoke compromised keys

**Secrets Management:**
- Never hardcode secrets
- Use environment variables
- Use secret management service (optional)
- Audit secret usage
- Rotate secrets regularly

**Dependencies:**
- Audit dependencies for vulnerabilities
- Keep dependencies updated
- Use dependency scanning tools
- Review security advisories
- Patch vulnerabilities promptly

**Code Security:**
- Static analysis (security scanning)
- Dynamic analysis (security testing)
- Penetration testing
- Code review
- Security training

## Usage

This skill should be invoked for:
- Security implementation
- Security audits
- Vulnerability assessment
- Security best practices
- Incident response

## Dependencies

- zylforge-core (for evidence-driven development)
- Authentication system (future implementation)
- Encryption libraries (future implementation)

## Examples

**API Key Management:**
1. Never commit API keys
2. Use environment variables
3. Document required environment variables
4. Rotate keys regularly
5. Revoke compromised keys

**Security Audit:**
1. Review authentication implementation
2. Review authorization implementation
3. Review encryption implementation
4. Review audit logging
5. Identify security gaps
6. Provide recommendations
