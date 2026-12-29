# V13 verification — 2026-12-26

Executed with Node 24 and a fresh disposable SQLite database. V12 source and data were not edited. All runtime data and credentials have been excluded from delivery.

- ESLint: PASS.
- Route type generation and TypeScript typecheck: PASS.
- Unit tests: 44 passed, 0 failed (including four V13 tests and retained earlier coverage).
- Production Next.js build: PASS.
- Production start and full HTTP integration smoke suite (tests/smoke.mjs): PASS, exit code 0.
- Public route and health checks: PASS.
- Studio authorization, draft isolation, preview, publish, campaigns, revisions, media and PWA/SEO routes: PASS.
- V13 live feed count/revision after vacancy publication, closure/reopening, private duplication, authenticated faculty live page, conversion of hiring enquiry to private vacancy, same-origin admin preview headers, control guide authorization: PASS.
- Existing faculty profile, private resumes and authorization, application duplicates, shortlist, notes, recycle bin, forms, dashboards, CSV authorization: PASS.
- Matching, imports, private documents, employer ownership/role isolation, metrics, separate PWA manifests, consent/share/revoke, private demo videos and consultations: PASS.
- The prior V12 color-pair tests are included in the current passing unit suite. See V12_TEST_RESULTS.md for the tested default contrast ratios.

Limits: Actual desktop/mobile rendered layout, keyboard, pointer, scroll, interval-based auto-refresh and visual editor clicks require real-browser acceptance. The available Chromium launcher has no installed browser binary; the HTTP and unit suites do not replace browser QA. Production Neon PostgreSQL, R2, scanner, SMTP, HTTPS/PWA installation, legitimate institute logos and live external service credentials require separate staging verification. No production deployment was performed.
