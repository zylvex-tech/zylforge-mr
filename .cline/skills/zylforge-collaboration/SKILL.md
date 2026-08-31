# ZylForge Collaboration Skill

**Purpose:** Implement and maintain ZylForge collaboration features, including real-time sync, comments, and team workflows.

## Collaboration Principles

**Offline-First:**
- Core collaboration works offline
- Sync when connection available
- Conflict resolution
- Graceful degradation

**Real-Time:**
- Real-time collaboration when online
- Presence indicators
- Live updates
- Conflict resolution

**Permission-Aware:**
- Role-based access control
- Permission checks
- Secure collaboration
- Audit logging

## Collaboration Features

**Project Sharing:**
- Share projects with teams
- Permission management
- Access control
- Expiration management

**Real-Time Collaboration:**
- Multi-user editing
- Live updates
- Presence indicators
- Conflict resolution

**Comments and Discussions:**
- Comments on projects
- Discussions on geometry
- @mentions
- Notifications

**Annotations:**
- Geometry annotations
- Spatial annotations
- Markup tools
- Review modes

**Reviews and Approvals:**
- Design reviews
- Approval workflows
- Change tracking
- Version history

## Collaboration Architecture

**Sync Engine:**
- Automerge CRDT for offline-first sync
- Conflict resolution
- Patch generation and application
- Real-time sync when online

**Presence System:**
- User presence indicators
- Active user tracking
- Collaboration sessions
- Session management

**Notification System:**
- In-app notifications
- Activity feed
- @mention alerts
- Collaboration alerts

## Collaboration UI/UX

**Team Dashboard:**
- Team overview
- Member list
- Activity feed
- Recent projects

**Shared Workspaces:**
- Project list
- Collaboration sessions
- Activity indicators
- Access controls

**Comments Interface:**
- Comment threads
- @mentions
- Rich text support
- Attachment support

**Annotation Tools:**
- Geometry markup
- Spatial annotations
- Review modes
- Export options

## Collaboration Backend

**Current State:** ABSENT (only aspirational mentions)
**Planned State:** Full collaboration backend with:
- Team data model
- Project sharing data model
- Comment data model
- Annotation data model
- Review data model
- Presence system
- Notification system

## Usage

This skill should be invoked for:
- Collaboration UI/UX implementation
- Real-time sync implementation
- Comments and discussions
- Annotations and reviews
- Team workflows

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-engineering (for engineering workspace integration)
- Automerge (CRDT sync)
- Collaboration backend (future implementation)

## Examples

**Project Sharing:**
1. Select project
2. Choose sharing options
3. Set permissions
4. Invite collaborators
5. Monitor access

**Real-Time Collaboration:**
1. Join collaboration session
2. See presence indicators
3. Edit collaboratively
4. Resolve conflicts
5. Sync changes
