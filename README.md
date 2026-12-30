# Integrity Consultancy V14.1 — Complete Professional Edition

All 22 V13 content blocks are enabled by default, with the modern V14 layout, restored original copy, three campaigns, and all public pages, CMS and private workspaces kept intact. See [START-HERE.txt](START-HERE.txt) and [V14.1 release checklist](docs/runbooks/V14.1_RELEASE.md). The content is not reduced; exact untouched V13/V14 presentation defaults are upgraded on read, keeping custom CMS fields and records.

# Original project documentation

This is a new local-safe source package, not an automatic live deployment. V13 documentation below is retained for functionality and rollback reference.

# Integrity Consultancy — V13 Recruitment & Website Studio Edition

Original editorial recruitment website with the modern IC shield derived from the client’s existing mark (legacy metallic option retained), and a private master recruitment workspace. The reference informs the business structure, not a pixel-for-pixel recreation. No payment or billing flow.

## Start locally (Windows PowerShell)
Requires Node.js 24 and npm. Extract into a NEW folder, preserving any earlier project and its data.
```powershell
Set-Location -LiteralPath "E:\Project\Integrity-Consultancy-V13"
npm ci
npm run setup
npm run admin:create
npm run dev
```
Public: http://localhost:3000
Admin: http://localhost:3000/admin
Employer: http://localhost:3000/employer/login

The administrator command prompts for your own email and password; no default admin credentials are shipped. Development setup generates .env.local and an isolated SQLite database under .private. The public site starts with the client-supplied phone and email; WhatsApp initially uses the same phone number. Real vacancies are published by the administrator; no example jobs are shown by default.

## Included
- Original responsive public interface: hero/banner, live urgent hiring notice, job filters and detail pages, faculty/employer paths, services, career services, FAQ, blog, community and social links.
- Jobs: draft/publish/expiry, confidential employer, city/state, subject/category, salary period, accommodation and food, professional WhatsApp share.
- Faculty: private account/profile, alternative mobile, resume upload and replacement, demo lecture upload, saved jobs, application history and consent management.
- Employer: public enquiry and admin-provisioned private account, own requirements and explicitly shared professional candidate summaries.
- Master admin: faculty and archive resume search, bulk resume storage, demo video library, employers, jobs, applications, ATS, matching rules, sharing, interviews, offers, placements, CSV tools, reports, audit logs, recycle bin and monitoring.
- Website Studio: draft, preview, publish, revision history, configurable brand, business details, social/community, theme, navigation, footer, banners, page content, section ordering and visibility, welcome animation and opt-in sound. Structured content editing, not a free-form code editor.
- Separate public/admin PWA manifests with a shared privacy-safe service-worker implementation. Private data is not cached for offline use. Actual installability must be tested on deployed HTTPS origins.

## Production
Existing supported code paths: local SQLite for development, Neon PostgreSQL driver for cloud, Cloudflare R2 private objects with a required production malware-scanning service. See docs/runbooks/DEPLOYMENT.md and R2_SETUP.md. AWS Amplify hosting and native managed database are discussed separately in docs/runbooks/AMPLIFY.md; AWS native database integration is not implemented in this release. No cloud credentials are shipped.
Verify SMTP/password recovery, signed uploads, production limits, browser appearance, installability, permissions and backup/restore in staging before launching. Do not ship local mode to production.
See docs/V13_HANDOVER.md, docs/V7_IMPLEMENTATION.md and docs/TEST_RESULTS.md for scope and verification.

## V12 dual-theme polish
V12 keeps the compact editorial V11 layout and centered client logo. The public website has two independently editable palettes: light ivory/white/deep indigo and dark plum/lavender/off-white. Both use contrast-tested primary actions. Website Studio → Colors & typography lets you set the default, allow/disable switching and customize both palettes with contrast feedback. The visitor preference persists on that browser. Admin workspace retains its separate professional appearance.

- Vacancies retain the responsive educator poster and selected education photography.
- Institution directory: Aakash Institute, ALLEN, Motion, Pulson, ATC, KAS, MOSA, PW. Verified source logo files are included for Aakash, ALLEN, Motion and PW. The four unresolved marks remain name-only until approved images are supplied. Studio → Media and Homepage sections → Institutions supports uploading logos, changing names/links, reordering and adding/removing entries (up to 24). Listings are neutral career-exploration references, NOT a claim of partnership or vacancies. Review trademark permissions before publishing; see docs/V12_BRAND_ASSETS.md.
- Footer social strip is icon-only, with accessible platform labels/tooltips and separate installation control. Update official social destinations in Studio.

- Footer and company history have editable client-supplied **Since 2010** and **15K+ Jobs** display text, separate from actual live vacancy totals. Verify these claims before publishing.
- New **Career consultation** public intake and administrator scheduling/status workspace. Requests are not confirmed appointments and no payments are taken.
- Expected joining availability (Immediately, Within one week, Within ten days, or longer) is present in faculty profiles, public hiring requirements and job posts; optional specific date remains compatible.
- Public demo lecture information page routes educators into their private upload workspace; admins have a searchable video library.
- Temporary social links lead to platform homepages, identified by accessible labels/tooltips until official links are entered. Phone, email, and WhatsApp are editable within Website Studio.
- Existing Help dock, admin isolation, storage and recruitment flows are preserved. Clickable FAQs, native PWA install prompt or device instructions, and a compact responsive admin header are included. See docs/V11_HANDOVER.md for migration and configuration steps.

## V13 recruitment and Studio upgrade
- Public Live Hiring is populated from genuine published, unexpired vacancies. Visitors do not need a login to browse jobs; registration is required to submit a faculty application.
- The public homepage checks vacancy revisions by polling (20 seconds by default, configurable 10–60 seconds); other job pages and the faculty portal check every 20 seconds. Updates appear automatically when the tab is visible, or on manual refresh. No WebSocket service is required.
- Faculty overview and Live Vacancies page display the same published catalogue, even before profile completion.
- Studio: six workspace entry points, searchable controls, authenticated saved-draft responsive homepage preview, visual section edit shortcuts, and public-page links. Save draft before refreshing the preview; publish to make content public. Job records are controlled independently from CMS publishing.
- Control Centre Guide: /admin/guide. Search by section, source data or operation for exact editor links and public routes.
- Recruitment: duplicate a vacancy privately; turn a hiring enquiry into a confidential vacancy draft without copying personal contacts or free-text notes. Review and publish separately.
- Modern transparent IC shield and public install icons; legacy metallic shield remains a selectable asset. Custom non-default logos are preserved.
- No new database migration or change in production service requirements for V13. Back up before upgrading an existing installation; see docs/V13_HANDOVER.md.
