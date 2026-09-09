# Project Recovery & Backup

ZylForge automatically creates recovery snapshots to protect against data loss
from crashes, power failures, or accidental closure.

## How Recovery Works

### Automatic Snapshots

Every time you save a project, ZylForge also writes a recovery snapshot to
a dedicated recovery directory. These snapshots are:

- **Bounded** — limited to a configurable maximum size
- **Validated** — JSON structure is verified before writing
- **Atomic** — written to a temp file first, then renamed
- **Backup-rotated** — previous snapshot kept as `.bak`

### Recovery Directory

Recovery snapshots are stored in your application data directory:

- **Windows**: `%APPDATA%/com.zylforge.desktop/recovery/`
- **macOS**: `~/Library/Application Support/com.zylforge.desktop/recovery/`
- **Linux**: `~/.local/share/com.zylforge.desktop/recovery/`

### Snapshot Lifecycle

1. **Write** — a snapshot is created on every project save
2. **List** — the UI shows available snapshots with timestamps
3. **Restore** — you can restore any snapshot as a new project
4. **Discard** — individual snapshots can be deleted
5. **Clear** — all snapshots can be cleared at once

## Corrupt Snapshot Handling

If a snapshot fails validation (malformed JSON, missing required fields, or
exceeds the size limit), it is:

- **Never surfaced as valid data** — corrupt snapshots are silently skipped
- **Counted separately** — the UI shows a count of corrupt snapshots
- **Discardable** — you can purge all corrupt snapshots without affecting valid ones

## Recovery API

```
write_recovery_snapshot(project_json) → success/failure
list_recovery_snapshots() → snapshot list
discard_recovery_snapshot(snapshot_id) → success/failure
clear_recovery_snapshot() → success/failure
discard_corrupt_recovery_snapshots() → count discarded
```

## Best Practices

- **Save frequently** — recovery snapshots are created on save
- **Use meaningful project names** — easier to identify in recovery list
- **Check recovery after crashes** — the latest snapshot may contain unsaved work
- **Clean up old snapshots** — discard snapshots you no longer need
