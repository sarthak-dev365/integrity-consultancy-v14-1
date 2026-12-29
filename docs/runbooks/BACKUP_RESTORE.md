# Backups and restore
Local: npm run backup:local creates a consistent SQLite snapshot in .private/backups using VACUUM INTO. Copy .private/documents separately to a private encrypted backup destination. Stop the app and validate a restore in a separate project folder using the matching database/document copies; never overwrite an active database without approval.

Neon: use client-approved independent PostgreSQL export/snapshot procedures (pg_dump with the direct connection and securely configured credentials; do not include secrets in command history). Export private document objects separately with a manifest of references and checksums. Encrypt backups, control access, automate only after approval, track retention and test restore in a separate staging branch.

The admin Backup Management section records references, status and restore-test acknowledgement. It does not automatically execute cloud exports. The storage view displays inventory, not real-time Drive quota. The recycle bin supports restore; permanent purge remains deliberately disabled until retention/privacy policy is approved.
