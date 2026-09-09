# User Management

This guide covers managing users: roles, bulk operations, and account lifecycle.

## Overview

ZylForge has three user roles: Admin, Instructor, and Student. Admins manage user
accounts through the Admin Dashboard.

## Roles

| Role        | Permissions                              |
|-------------|------------------------------------------|
| Admin       | Full access: users, courses, settings    |
| Instructor  | Courses, assignments, grading            |
| Student     | Assignments, portfolios                  |

## Adding Users

### Individual

1. Go to **Admin → Users**.
2. Click **Add User**.
3. Enter name, email, role.
4. Click **Add**.

### Bulk Import

1. Go to **Admin → Users → Import**.
2. Upload CSV:

```csv
name,email,role,course
Jane Doe,jane@university.edu,instructor,ME301
John Smith,john@university.edu,student,ME301
```

3. Click **Import**.

## Editing Users

1. Go to **Admin → Users**.
2. Click the user.
3. Edit name, email, or role.
4. Click **Save**.

## Removing Users

1. Go to **Admin → Users**.
2. Click the user.
3. Click **Remove User**.
4. Confirm.

## Deactivating Users

Deactivated users cannot log in but their data is preserved.

1. Go to **Admin → Users**.
2. Click the user.
3. Toggle **Active**.
4. Click **Save**.

## User Search

Search users by name, email, or role.

## User Analytics

View per-user activity:

- Login history.
- Features created.
- AI usage.
- Submissions.

## Related Articles

- [Admin Getting Started](/help/education/admin-start)
- [Institution Setup](/help/education/institution-setup)
- [Licensing](/help/education/licensing)

## Media Placeholders

- `user-management-list.png` — User list
- `user-management-add.png` — Add user dialog
- `user-management-bulk.png` — Bulk import
- `user-management-analytics.png` — User analytics
