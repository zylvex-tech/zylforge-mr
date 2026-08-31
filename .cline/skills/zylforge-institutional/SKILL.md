# ZylForge Institutional Skill

**Purpose:** Implement and maintain ZylForge institutional SaaS features, including licensing, user management, and administration.

## Institutional Architecture

**Organization Structure:**
- Institution hierarchy (institution → faculty → department → program → course → class)
- User roles (administrator, faculty, student)
- Permission system
- License and seat management

**Licensing Model:**
- Institution licensing (per-institution)
- Department licensing (per-department)
- Course/class licensing (per-course)
- Student licensing (individual)
- Educator licensing (individual)
- Trial/demo licensing

**User Management:**
- User accounts
- Role assignment
- Permission management
- Profile management

**Administration:**
- Institution settings
- Organization management
- Usage analytics
- Billing and payments
- License monitoring

## Institutional UI/UX

**Institution Dashboard:**
- Institution overview
- Usage statistics
- License status
- User activity
- System health

**User Management:**
- User list
- Role assignment
- Permission configuration
- Profile management

**License Management:**
- License overview
- Seat allocation
- Usage tracking
- Renewal management

**Settings:**
- Institution configuration
- Organization structure
- Policy configuration
- Integration settings

## Institutional Backend

**Current State:** ABSENT (only aspirational mentions)
**Planned State:** Full institutional backend with:
- Institution data model
- User data model
- License data model
- Permission system
- Billing integration
- Analytics system

## Usage

This skill should be invoked for:
- Institutional UI/UX implementation
- Licensing workflows
- User management workflows
- Administration workflows
- Permission system implementation

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-uiux (for institutional UI/UX patterns)
- Institutional backend (future implementation)

## Examples

**License Management:**
1. Configure license type
2. Allocate seats
3. Monitor usage
4. Manage renewals
5. Generate reports

**User Management:**
1. Create user accounts
2. Assign roles
3. Configure permissions
4. Manage profiles
5. Monitor activity
