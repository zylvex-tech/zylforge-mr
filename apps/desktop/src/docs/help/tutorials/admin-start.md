# Admin Getting Started

This tutorial helps education administrators get started with ZylForge: setting up
your institution, managing users, configuring licensing, and monitoring usage.

## Overview

As an education administrator, you use ZylForge to:

- Set up your institution in ZylForge.
- Create and manage user accounts (instructors and students).
- Configure licensing and seat allocation.
- Monitor usage and compliance.
- Configure institution-wide policies.

ZylForge's education system supports multi-tenant institutions with custom branding,
role-based access control, and audit logging.

## Prerequisites

- ZylForge installed on your computer.
- An administrator account (provided by ZylForge or your IT department).
- Your institution's details (name, domain, logo).

## Your First Login

When you first launch ZylForge as an administrator:

1. The **Home** screen appears.
2. You see an **Admin Dashboard** button in the top-right corner.
3. The dashboard shows:
   - Institution overview (name, domain, license status).
   - User counts (admins, instructors, students).
   - Active courses.
   - Recent activity.

## Setting Up Your Institution

To configure your institution:

1. Go to **Admin Dashboard → Institution**.
2. Fill in the institution details:
   - **Name**: Your institution's full name.
   - **Domain**: Your institution's email domain (for example, "university.edu").
   - **Logo**: Upload your institution's logo.
   - **Colors**: Set the primary and secondary colors for branding.
3. Click **Save**.

### Branding

ZylForge applies your branding to:

- The login screen.
- The home screen header.
- The sidebar.
- Email notifications.
- PDF reports.

### Policies

Configure institution-wide policies:

- **AI Usage**: Whether AI is allowed, restricted, or disabled.
- **Provenance Requirements**: Whether provenance must be declared.
- **Export Formats**: Which export formats are allowed.
- **Data Retention**: How long to keep student data.

## Managing Users

ZylForge has three user roles:

| Role        | Permissions                                          |
|-------------|------------------------------------------------------|
| Admin       | Full access: manage users, courses, settings, audit  |
| Instructor  | Create courses, assignments, grade submissions       |
| Student     | Complete assignments, build portfolios               |

### Adding Users

1. Go to **Admin Dashboard → Users**.
2. Click **Add User**.
3. Fill in the user details:
   - **Name**: The user's full name.
   - **Email**: The user's email address.
   - **Role**: Admin, Instructor, or Student.
   - **Courses**: Which courses the user is enrolled in (for students) or teaching
     (for instructors).
4. Click **Add**.

The user receives an email with login instructions.

### Bulk Import

To import multiple users at once:

1. Go to **Admin Dashboard → Users → Import**.
2. Upload a CSV file with columns: name, email, role, course.
3. ZylForge creates the accounts and sends invitation emails.

CSV format:

```csv
name,email,role,course
Jane Doe,jane@university.edu,instructor,ME301
John Smith,john@university.edu,student,ME301
```

### Managing Roles

To change a user's role:

1. Go to **Admin Dashboard → Users**.
2. Click the user's name.
3. Change the role in the User Panel.
4. Click **Save**.

### Removing Users

To remove a user:

1. Go to **Admin Dashboard → Users**.
2. Click the user's name.
3. Click **Remove User**.
4. Confirm the removal.

Removed users lose access immediately. Their data (submissions, portfolios) is
retained according to the data retention policy.

## Configuring Licensing

ZylForge uses a seat-based licensing model for educational institutions.

### License Types

| License    | Target        | Features                              | Price      |
|------------|---------------|---------------------------------------|------------|
| Student    | Students      | Full modelling, AI, assignments       | Per seat   |
| Instructor | Instructors   | All student features + grading, course management | Per seat |
| Admin      | Administrators | All features + user management, analytics | Per seat |

### Viewing License Status

1. Go to **Admin Dashboard → Licensing**.
2. The License Panel shows:
   - Total seats purchased.
   - Seats allocated.
   - Seats available.
   - License expiration date.

### Allocating Seats

To allocate seats:

1. Go to **Admin Dashboard → Licensing → Allocate**.
2. Select the license type.
3. Enter the number of seats to allocate.
4. Click **Allocate**.

Seats are allocated from the available pool. If you need more seats, contact ZylForge
sales.

### Seat Management

To manage individual seat allocations:

1. Go to **Admin Dashboard → Licensing → Seats**.
2. The Seat Panel shows all allocated seats with:
   - User name and email.
   - License type.
   - Allocation date.
   - Last activity date.

You can reassign seats from inactive users to new users.

## Monitoring Usage

ZylForge provides comprehensive usage monitoring:

### Usage Dashboard

1. Go to **Admin Dashboard → Analytics**.
2. The Analytics Dashboard shows:
   - Daily active users.
   - Features created per day.
   - AI interactions per day.
   - Submissions per day.
   - Storage usage.

### User Activity

To view a specific user's activity:

1. Go to **Admin Dashboard → Users**.
2. Click the user's name.
3. The User Panel shows:
   - Login history.
   - Features created.
   - AI usage.
   - Submissions.
   - Portfolio items.

### Compliance Reports

To generate compliance reports:

1. Go to **Admin Dashboard → Reports**.
2. Select the report type:
   - **Usage Report**: Summary of all user activity.
   - **License Compliance**: Seat allocation and usage.
   - **Academic Integrity**: AI usage and provenance statistics.
   - **Audit Log**: All administrative actions.
3. Set the date range.
4. Click **Generate**.

The report is generated as a PDF or CSV file.

## Audit Logging

ZylForge logs all administrative actions in an immutable audit log:

- User creation, modification, removal.
- Course creation, modification, deletion.
- Assignment creation, publication, grading.
- License allocation, reassignment.
- Policy changes.

### Viewing the Audit Log

1. Go to **Admin Dashboard → Audit Log**.
2. The log shows all actions with:
   - Timestamp.
   - User who performed the action.
   - Action type.
   - Details.
3. Filter by user, action type, or date range.

### Exporting the Audit Log

1. Go to **Admin Dashboard → Audit Log → Export**.
2. Choose the date range and format (CSV or PDF).
3. Click **Export**.

## Institution Settings

### Domain Configuration

Configure your institution's email domain:

1. Go to **Admin Dashboard → Institution → Domain**.
2. Enter your domain (for example, "university.edu").
3. ZylForge verifies domain ownership by checking for a DNS TXT record.
4. Once verified, all users with email addresses at that domain are automatically
   associated with your institution.

### SSO Configuration

To configure single sign-on:

1. Go to **Admin Dashboard → Institution → SSO**.
2. Select your SSO provider (SAML, OAuth2, OpenID Connect).
3. Enter the provider details (issuer URL, client ID, client secret).
4. Click **Save**.

Users can now log in through your institution's identity provider.

### LMS Integration

To integrate with your LMS:

1. Go to **Admin Dashboard → Institution → LMS**.
2. Select your LMS (Moodle, Canvas, Blackboard).
3. Enter the LMS API credentials.
4. Click **Save**.

ZylForge syncs courses, enrollment, and grades with the LMS.

## Best Practices for Admins

1. **Start with a pilot**: Test ZylForge with a small group before rolling out
   institution-wide.
2. **Clear policies**: Publish clear policies on AI usage, provenance, and academic
   integrity.
3. **Training**: Provide training for instructors and students.
4. **Monitor usage**: Regularly check the analytics dashboard.
5. **Compliance**: Generate compliance reports regularly.
6. **Support**: Designate a support contact for ZylForge issues.

## Common Admin Issues

**Users not receiving emails**: Check spam folders. Verify the email domain is
correct. Ensure your email server is not blocking ZylForge emails.

**License seats exhausted**: Reassign seats from inactive users. Contact ZylForge
sales to purchase more seats.

**SSO not working**: Verify the SSO configuration. Check that the identity provider
is correctly configured.

**LMS sync failing**: Verify the LMS API credentials. Check that the LMS API is
accessible from your network.

## Related Articles

- [Student Getting Started](/help/tutorials/student-start)
- [Instructor Getting Started](/help/tutorials/instructor-start)
- [Institution Setup](/help/education/institution-setup)
- [User Management](/help/education/user-management)
- [Licensing](/help/education/licensing)

## Media Placeholders

- `admin-dashboard.png` — Admin dashboard overview
- `admin-institution.png` — Institution settings panel
- `admin-users.png` — User management panel
- `admin-bulk-import.png` — Bulk user import dialog
- `admin-licensing.png` — Licensing dashboard
- `admin-analytics.png` — Analytics dashboard
- `admin-audit-log.png` — Audit log viewer
- `admin-sso.png` — SSO configuration panel
