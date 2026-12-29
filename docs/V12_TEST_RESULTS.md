# V12 verification — 2026-12-26

Executed with Node 24 against a fresh disposable SQLite database. The V11 project and its data remained unchanged.

- ESLint: PASS.
- TypeScript route generation and typecheck: PASS.
- Unit tests: **40 passed, 0 failed**. V12 tests cover both palettes' default contrast, saved preferences/default mode, Studio validation, directory editing, legacy config upgrade and retained custom content.
- Production Next.js build: PASS; compiled CSS contains V12 theme and institution-tile rules.
- Production startup and full tests/smoke.mjs: PASS.
- Database health; public routes, compact pages, phone/email/WhatsApp, light mode default, desktop/mobile switch markup, institution names and four logo asset URLs, vacancy poster, Help, FAQ, icon-only social markup and install control: PASS.
- Studio authorization, draft isolation, dark default in preview and public after publication, independent dark palette setting, editable institution list, banners, social links, announcement, revision conflict, media upload, history restore and PWA/SEO endpoints: PASS.
- Job publication, institution keyword search and confidential employer protection; joining preferences: PASS.
- Faculty profile, private resume search/download and access isolation, duplicate applications, shortlist, notes, recycle/restore, forms, dashboards, CSV and admin authorization: PASS.
- Matching, imports, private document bulk upload, metadata editing and role isolation, employer ownership, metrics, PWA manifests, consent/share/revoke and demo video upload/read/search/removal: PASS.
- Joining availability, public demo entry, milestones, consent, private career consultation and scheduling authorization: PASS.

Default color pairs (relative luminance method): Light body/background 14.96:1, white on primary 5.45:1, headings/background 13.93:1. Dark body/background 16.07:1, white on primary 6.14:1, headings/background 11.89:1. Each of the eight tested pairs in each palette met 4.5:1 (normal text threshold); these are color-pair checks, not a complete accessibility audit.

**Not yet verified:** real browser rendering and actual clicks/keyboard/scroll on phone and desktop. The Chromium launcher has no installed browser binary and the Playwright download was blocked; SSR, styles, state logic and backend tests do not replace real-browser acceptance. Production hosted Neon, R2, malware scanner, SMTP, official social profiles, PWA installation and deployment/HTTPS require configured staging. Logo sources and permissions review: see V12_BRAND_ASSETS.md. No ambiguous or fabricated marks were included.
