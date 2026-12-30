# Integrity Consultancy V11 — Corporate Final Edition

V11 extends V10 without deleting existing recruitment workflows or user content. The original approved IC logo remains centered in sticky responsive navigation. Compact content pages, career consultation, demo lectures, joining windows, job publication, Help, FAQ, public/admin PWA and all private workspaces remain.

## Design and content
- One fixed light corporate identity with warm ivory (#FFFDF2), paper-white cards, deep plum (#24182E) topbar/footer, deep violet (#2D1C68) headings, crimson (#C52D4D) primary buttons, and charcoal (#29232F) text. Fixed color scheme avoids an incorrect mixed appearance. No dark/light switch, local persistence, or theme switch setting in Studio.
- Responsive teaching-career poster uses an original education photo; active job cards and all filtering remain. Additional story and consultation imagery is editable. Photos are illustrative, not identified candidates, staff or proof of placements.
- New institution directory near the lower homepage: Aakash Institute, ALLEN, Motion, Pulson and ATC (names as supplied). These are career-exploration entries, not confirmed partners, endorsements or live openings. No third-party logo files are bundled. Add authorized logos in Website Studio → Media, then Homepage sections → Institutions. Rename, reorder, remove, change the corresponding job-search links or hide the section. Actual jobs are separately published by authorized admins. Confidential employer names cannot be matched by the public employer keyword search.
- Dedicated social and install strip in footer. Configured social profiles link directly, unconfigured placeholder links point to platform homepages and are explicitly identified. Add approved official URLs in Website Studio → Social media & WhatsApp, or turn off placeholders.
- Footer and history retain supplied Since 2010 / 15K+ Jobs display copy, not the live total. Verify before launch. Actual contact defaults remain +91 94561 01138 and iitneetconsultancy@gmail.com.

## Fresh install
Extract into a new directory. Windows PowerShell: npm ci → npm run setup → npm run admin:create → npm run dev. Open http://localhost:3000 and /admin. No credentials or private files are in the ZIP.

## Existing install
Back up source, database, private storage and .env.local before migrating. Test an isolated copy against a staging database. Do not replace existing database or .env.local with QA data; there is none bundled. No destructive database-schema change is needed for this visual update. Config hydration adds missing fields and the institution section; existing custom content and color choices remain. Unedited V10 palette values are upgraded together. Existing Studio settings such as disabled story imagery and section visibility are respected. If you want the new story photo, enable Homepage sections → Story → Show image. Existing old snapshots hydrate safely, and new saves force off the obsolete theme flag. Save, preview, publish only after verifying all settings.

## Browser and production acceptance
Review at desktop (1440 and 1024) and mobile (390 and 360) widths, including nav sticky behavior and menus, cards, form fields, vacancy poster, FAQ, directory, footer social labels, help and job search. Review text contrasts after any custom palette changes. Confirm official contacts, social URLs, real job data, any institution logo permissions, and claims before launch. Test external Neon, R2/malware scanning, SMTP and PWA install on actual HTTPS staging. See docs/TEST_RESULTS.md for the checks run for this build.
