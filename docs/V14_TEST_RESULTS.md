# Integrity V14 verification report

Local execution on Node 24.24.0, Next.js 16.5.2, disposable SQLite and synthetic fixtures only.

- npm ci: passed (396 dependencies installed)
- npm run lint: passed
- npm run typecheck: passed
- npm test: 74 passed, 0 failed (existing backend, security, queue, CMS tests retained; V14 design assertions updated and migration/import checks added)
- npm run build: passed, production Next.js application compiled
- Local HTTP/database smoke: passed, including public pages, authentication/role isolation, draft/publish/preview/revisions, synthetic live jobs, resume/demo upload and authorised download in local mode, application duplicate check, employer ownership, candidate sharing, analytics, consultations, CSV and recycle/restore.
- Actual browser: 46 page/viewport navigation checks passed; checked homepage from 320 to 1440 CSS pixels, mobile and desktop routes for public pages, admin sign-in, employer sign-in, authenticated admin overview/jobs/Studio/talent centre and faculty overview/profile/resume. No horizontal document overflow or uncaught browser exceptions in these checks.
- Native mobile menu light theme foreground/surface contrast: 15.53:1. Dark: 12.19:1. Escape close, focus restoration, nested menu navigation and sidebar open/close verified. Visual review of final homepage and admin overview performed.
- Scan watcher, private B2 signing, immutable readback, access constraints and failed/expired handling are covered by retained regression tests. No real malware scanner, external B2/Neon, hosted SMTP, external DNS changes or hosted Vercel deployment tested here.
- Windows CMD scripts created for the user's existing workflow; execution on the user's Windows machine remains to be checked. Local tests do not guarantee all devices, every module state, external services or future client data will be error-free.
- QA records, generated database, logs, screenshots and secrets are not included in the release. Existing V13 approved assets and old runbooks retained. No production source branch or cloud state modified.
