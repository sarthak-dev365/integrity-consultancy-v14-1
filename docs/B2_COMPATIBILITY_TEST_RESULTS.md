# V13 Backblaze B2 compatibility patch — verification

Base: original Integrity Consultancy V13 (not the AWS Gen 3 branch).
No schema migration, dependency changes, UI redesign, or real candidate data.

Validated in a disposable Linux workspace with Node 24.24.0 / Next.js 16.5.2:
- ESLint: passed.
- Next.js type generation + TypeScript: passed.
- Unit tests: 51 passed, 0 failed (44 original + 7 new).
- Optimized Next.js production build: passed.
- Fresh local SQLite initialization and end-to-end HTTP smoke suite: all printed PASS groups completed, including public jobs, draft/publish, admin, faculty, resume, demo video, authorization, search, recycle/restore, and V13 live feed.
- B2 mock tests: region/endpoint/signature, strict keys and lengths, version listing and exact version deletion, safe errors, scanner requirement, scanned resume/video provider metadata and checksum rejection.
- No actual Backblaze API calls, credentials, Neon test data or third-party scanner calls were made. The operator must run the supplied synthetic B2 staging check and later browser tests. Billing caps, data region, CORS, scanner, SMTP, production hosting, actual versioning and real-world performance remain release gates.
- Admin/faculty removal remains reversible database soft-deletion; true permanent erasure of retained clean records needs a business-approved purge policy. Version-aware cleanup applies to storage-delete calls, not soft-delete/restore controls.
