# Integrity Consultancy V9 — Corporate Recruitment Edition

## What changed
V9 adds a distinct, editorial plum/cream identity while retaining the approved brand shield. The desktop header includes a centered mark and separate navigation rail; the mobile header keeps the logo centered and uses a compact menu. The original cream recruitment hero contains a consultation request and scrollable live job list. Services, company history, categories, joining workflow, career support, consultation and demo lecture bands, and complete footer use a consistent design. The fixed Help button is a support link drawer, not a live chat service.

## Admin controls
- Website Studio → Footer & links: showAchievements, establishedYear (2010), achievementValue (15K+), achievementLabel (Jobs). These figures are requested display copy (not automatic active job counts). Verify them before publication. Existing database-based statistics are separate.
- Website Studio → Colors & typography: palette, motion, theme switch; preview saved drafts and publish. Light/dark choice persists in the browser; the light hero and selected CTA bands deliberately retain cream contrast.
- Website Studio → Header & navigation: menu links, logo under Brand & logo; public admin link excluded.
- Website Studio → Homepage sections: hero text, independent consultation and demo blocks, order and visibility, live jobs configuration.
- Website Studio → Public page content: consultation and demo-lectures copy, form labels, navigation, SEO.
- Website Studio → Business contacts: official/alternative phone, email, WhatsApp, hours and location. No random reachable phone number is configured. Local samples are clearly labelled and not telephone/WhatsApp links. Enter client-authorized contacts before launch.
- Website Studio → Social media & WhatsApp: enter official profile URLs, disable placeholder links and publish. When enabled, placeholder platform links are differentiated by tooltip and footer preview label; they are not official Integrity accounts.
- Careers → Career consultations (/admin/consultations): search requests, read contact details, enter a confirmed date/time in IST and staff notes, set status new/contacted/scheduled/completed/cancelled. The public booking form records consent and preferred date/time; it does not confirm an appointment, send automatic booking email or collect payment. Staff confirms details directly.
- Jobs, employer hiring requests and candidate profile carry the joining windows Immediately / Within one week / Within ten days; optional actual date remains available for jobs and hiring requests, and earlier date-only records continue to display.
- Public /demo-lectures explains private demo recording and links into /faculty/demo-videos. Faculty can upload up to three active MP4/WebM videos (50 MiB each); admin reviews, searches and soft-deletes those records. No public candidate video listing is exposed. Existing bulk resume archive, document search and matching are retained.

## Upgrade from V8
Keep your older folder and database backup. Extract and run V9 from a **new** directory first. For fresh development, npm ci, npm run setup, npm run admin:create, npm run dev. The local database is disposable and never packaged.

No destructive schema changes: consultations are a new kind in ic_records, and joining windows are new JSON fields. On existing hosted deployments, first back up PostgreSQL and private objects, then run the migration command on staging. Saved published Website Studio configurations retain old user-edited values; new config fields and sections hydrate with defaults. To use the new V9 aesthetic, manually update palette and consultation links in the draft; only use Reset draft to defaults if willing to lose earlier draft content. Review preview, then publish. Existing files and user records are not migrated by copying source ZIPs.

## Deployment checklist
Use Neon DB and Cloudflare R2 private buckets with configured malware scanner as already supported. AWS Amplify native database is not implemented. Setup and deployment instructions are in docs/runbooks, including separate deployments and domain settings. Real cloud credentials are not packaged or required for local smoke. Before launch configure official contacts, social profiles, only verified real jobs, company milestones, client-approved policies, mail/verification, file upload security with real storage, backup and restore, HTTPS, and production PWA tests. Test separate public/admin routes and the noindex directives.
