# Integrity Consultancy V13 — refreshed website and automatic document review

## Existing project only
The included update patch expects the **previous Netlify Free patch already applied** on `neon-production-v13` (the user had staged it on top of de417ee). No database migration, CMS reset, credential replacement, payment upgrade, system installation or domain/DNS change is part of this update. All existing saved database data and private documents stay in place. Keep your encrypted pre-launch backup and original Git history. The full source folder is a separate reference/fresh-install copy; do not paste it over the existing project or copy secrets into it.

## User-facing refresh
- Responsive image-led recruitment hero with CMS-controlled campaigns, mobile-specific image, accessible search, private recruitment actions and actual live vacancies.
- Consistent public sections, forms, job cards, institution directory, footer, and responsive admin, faculty and employer workspace styling.
- Keep the approved logo, saved CMS colors and content, public/private routes, published jobs, links, legal policies, light/dark preference, and all existing modules.
- Footer legal row contains only configured legal links, not a duplicate WhatsApp action. Contact and social icons remain.
- Red slow pulse beside actual urgent jobs, enabled notices and pending private uploads, with readable static text and reduced-motion support.
- Status page checks only visible pending uploads; 12s checks initially, 30s during longer waits. Manual refresh is still available. Existing document remains usable until new upload clears validation, ClamAV and immutable readback. No bypass.

## Local scanning
A successful prepare and complete HTTP 202 means uploaded to private quarantine, not approved. Run the existing portable ClamAV and HTTPS scanner gateway. Then start WATCH-STAGING-SCANS.cmd to check the staging queue automatically. Healthy worker repeats every 15s after work, 30s while idle. After failed batches it waits 60s and stops after five consecutive failures. It uses the exact existing target guard, direct Neon advisory lock, scanner authentication and transactional B2 verification. Nothing is exposed publicly. For production, only when ready, use WATCH-PRODUCTION-SCANS.cmd and confirm Y. Never run staging and production workers accidentally against the wrong environment. Stop between batches when finished; interrupted uploads may need re-upload.

Actual scan time depends on file size, the local engine, B2 transfers and network. The hosted site still runs while the laptop is off; new uploads are quarantined and wait for a running worker. The ~20h expiry still applies. On free quotas, leave the watcher on only while needed; polling wakes Neon and consumes compute, and hosted requests consume Netlify credits.

## Release steps
1. Stop old Next dev with Ctrl+C. Keep existing scanner windows open. Extract delivery kit into a separate folder on E:.
2. Run UPDATE-EXISTING.cmd to check branch, baseline, existing staged Netlify files, and apply/check the incremental patch, run lint/typecheck/tests/build. No commit or push is automatic.
3. Run START-STAGING-APP.cmd in one CMD and WATCH-STAGING-SCANS.cmd in another. Upload one harmless PDF and a small video from the existing test account. Wait for cleared status and check download/preview/old-version replacement. Do not test with real candidate documents. Use Ctrl+C to stop staging and watch when done.
4. Optionally run RESPONSIVE-REVIEW.cmd with staging running. It opens a temporary headless Chrome or Edge profile (not your profile), tests 18 desktop/tablet/mobile page-width combinations, and writes only private local screenshots/report. Manual checks remain necessary for authenticated panels and controls. Any REVIEW outcome must be investigated before launch.
5. The existing public.netlify.env and admin.netlify.env already generated with 19 variables each remain valid. No credentials need to be re-entered. Import each only into its respective production project, not PR previews. Review production administrator verification, actual SMTP and hosting before go-live. No deployment has been made by this update.

## Test scope
The accompanying QA report states actual checks performed. This does not certify production services, device rendering, network latency, security against every threat, or all possible data.
