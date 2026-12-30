# Integrity Consultancy V10 — Compact Professional Edition

V10 uses the client's reference for the functional hierarchy and palette direction, but provides an original branded design: a two-level sticky header, centered approved IC logo, slim utility bar, compact recruitment desk and modest editorial headings. All inner page introductions are text-only and compact. Content grids, job cards, service rows, footer directory and responsive navigation use a consistent content width. A page image uploaded through Website Studio is an optional small figure after the main content rather than a large banner. FAQs use native keyboard-accessible, mutually exclusive details accordions. The persistent Help drawer has the actual configured telephone, email and WhatsApp links.

## Editable content and contacts
- Website Studio → Business contacts: supplied number +91 94561 01138 and email iitneetconsultancy@gmail.com are the fresh-install defaults. WhatsApp initially uses the same number; confirm that it is registered before launch. Set separate WhatsApp details if needed.
- Website Studio → Social media & WhatsApp: until profile URLs are supplied, configured placeholders open their respective platform homepages, not official accounts. Their accessible labels/tooltips identify this. Disable placeholder links if desired.
- Website Studio → Header & navigation: sticky setting and links are editable. Admin is not advertised in the public navigation.
- Website Studio → Colors & typography: public light and dark modes; hero uses an intentional ivory surface for readability. Public theme persists on the same browser.
- Website Studio → Footer: Since 2010 and 15K+ Jobs are client-supplied marketing values, separate from actual active job totals.
- Website Studio → Homepage sections: manage enabled blocks, copy, order, motion. Recruitment desk includes live jobs; the standalone ticker is shown only on alternate hero layouts, preventing duplicate live lists.

## Install and portal
Both the footer install button and authenticated admin header install button attempt the browser's genuine native PWA prompt if available; otherwise they open device-specific installation instructions. HTTPS or localhost and a compatible browser are required. Admin has a separate manifest; private data is never cached. A browser may not expose the prompt after dismissal or if app installation is disabled.

## Existing deployment
Extract V10 into a new directory for initial testing. For existing data, do not replace the .env.local, database or private storage. Back up data; deploy source to staging first. Existing saved Studio values are not overwritten by V10 defaults: update the business contact fields, remove any old example role or large page image, review the palette/content, preview, then publish. Resetting a Studio draft discards its custom edits; do not reset without a backup. Existing admin, faculty, employer, recruitment workflow and storage functionality are retained. Follow the production runbooks; live service credentials are not included.

## Verification
See TEST_RESULTS.md for executed checks and remaining visual and deployment testing.

## Client visual acceptance checklist (on your local Chrome or Edge)
1. At 1440×900: the utility bar remains slim, primary navigation and brand occupy one line, and the hero shows the consultation panel beside the introductory copy. Scroll several sections: the header and Help trigger remain available.
2. At 1024×768: the central logo, menu and theme control remain inside the viewport; open both navigation menus and close with Escape or an outside click.
3. At 390×844 and 360×780: no horizontal page scrolling; hero, career cards, inquiry/consultation forms and footer stack; call/WhatsApp links and Help are accessible.
4. Toggle Light and Dark from desktop and mobile; check About, FAQ, jobs, contact, register, demo lectures and consultation. FAQ summaries open on click and only one answer in each accordion group stays open.
5. Open /admin/login and sign in; confirm Install admin app button on login and dashboard, responsive module navigation, and all CMS editing operations.
6. Test actual installation in supported Chrome/Edge on localhost or staging HTTPS and iPhone Add to Home Screen. Test real SMTP/Neon/R2/scanner and check official social profile URLs before publication.
