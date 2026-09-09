# Administration

This guide covers the admin panel in ZylForge: institution settings, user roles,
and audit trail.

## Overview

The admin panel provides tools for managing your institution's ZylForge deployment:
user management, course oversight, licensing, and compliance monitoring.

## Accessing the Admin Panel

Click **Admin Dashboard** in the top-right corner of the Home screen (admin users
only).

## Institution Settings

### Branding

- Upload institution logo.
- Set primary and secondary colors.
- Configure login screen appearance.

### Policies

- AI usage policy (allowed, restricted, disabled).
- Provenance requirements.
- Export format restrictions.
- Data retention policy.

### Domain

Configure your institution's email domain for automatic user association.

## User Management

### Roles

| Role        | Permissions                              |
|-------------|------------------------------------------|
| Admin       | Full access                              |
| Instructor  | Courses, assignments, grading            |
| Student     | Assignments, portfolios                  |

### Adding Users

1. Go to **Admin → Users**.
2. Click **Add User**.
3. Enter name, email, role.
4. Click **Add**.

### Bulk Import

Upload a CSV file with columns: name, email, role, course.

## Course Oversight

### Viewing All Courses

Go to **Admin → Courses** to see all courses.

### Course Analytics

- Enrollment counts.
- Assignment completion rates.
- Average grades.

## Licensing

### License Types

- Student: Full modelling, AI, assignments.
- Instructor: All student features + grading.
- Admin: All features.

### Seat Management

- View allocated/available seats.
- Reassign seats from inactive users.

## Audit Trail

All administrative actions are logged:

- User creation/modification/removal.
- Course changes.
- Policy changes.
- License allocation.

### Viewing the Audit Log

Go to **Admin → Audit Log**.

### Exporting

Export as CSV or PDF.

## Reports

### Usage Report

Summary of user activity.

### License Compliance

Seat allocation and usage.

### Academic Integrity

AI usage and provenance statistics.

## Related Articles

- [Admin Getting Started](/help/tutorials/admin-start)
- [User Management](/help/education/user-management)
- [Licensing](/help/education/licensing)

## Media Placeholders

- `admin-dashboard.png` — Admin dashboard
- `admin-users.png` — User management
- `admin-licensing.png` — Licensing
- `admin-audit.png` — Audit trail
