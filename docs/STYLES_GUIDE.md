# Custom CSS and component editing guide

Integrity Consultancy uses conventional custom CSS, organised by responsibility. There are no Tailwind utility class requirements and Tailwind packages have been removed from the new lockfile.

## Design change locations

| Section | React source | Custom CSS |
| --- | --- | --- |
| Colours, spacing, radius | — | src/styles/base/tokens.css |
| Global typography and defaults | src/app/layout.tsx | src/styles/base/typography.css, reset.css |
| Top bar | src/components/layout/header.jsx | src/styles/layout/topbar.css |
| Navigation / mobile menu | src/components/layout/navigation.jsx | src/styles/layout/navbar.css |
| Footer | src/components/layout/footer.jsx | src/styles/layout/footer.css |
| Welcome curtain | src/components/welcome-screen.jsx | src/styles/welcome/welcome-screen.module.css |
| Homepage hero and search | src/components/home/hero.jsx | src/styles/home/hero.css |
| Two audience journeys | src/components/home/audiences.jsx | src/styles/home/audiences.css |
| Subject and category discovery | src/components/home/categories.jsx | src/styles/home/categories.css, shared/cards.css |
| Trust strip | src/components/site.jsx | src/styles/home/trust.css |
| Current vacancies | src/components/home/vacancies.jsx | src/styles/jobs/job-card.css, shared/cards.css |
| Recruitment process | src/components/home/recruitment-process.jsx | src/styles/home/process.css |
| Hiring CTA | src/components/home/recruitment-cta.jsx | src/styles/home/cta.css |
| Public page title / content | src/components/site.jsx, src/app/(public) | src/styles/pages |
| Job board and detail | src/app/(public)/jobs | src/styles/jobs/job-listing.css, pages/details.css |
| Shared forms | src/components/forms.jsx | src/styles/forms/forms.css |
| Faculty signup/login | src/app/(public)/login, register | src/styles/auth/auth.css |
| Direct admin login | src/app/admin/login/page.jsx | src/styles/admin/login.css, auth/auth.css |
| Dashboard sidebar and top bar | src/components/dashboard.jsx | src/styles/dashboard/shell.css |
| Tables, stats and widgets | src/components/dashboard.jsx, admin-workbench.jsx | src/styles/dashboard |
| Recruitment admin tools | src/components/admin-workbench.jsx | src/styles/admin/workbench.css, portal.css |
| Faculty dashboard-specific details | src/app/faculty/[[...section]] | src/styles/faculty/portal.css |
| Motion | hero.jsx, welcome-screen.jsx | src/styles/base/motion.css, home/hero.css, welcome/welcome-screen.module.css |

## Rules for editing

- src/app/globals.css is an import entry point, not the place for section-specific declarations.
- Edit the corresponding CSS file, keeping its responsive breakpoints beside related rules.
- Prefer CSS variables from base/tokens.css to repeated brand colours.
- Keep role-specific rules scoped to .dashboard-admin or .dashboard-faculty.
- Respect prefers-reduced-motion. Keep the welcome interaction keyboard-operable.
- Public navigation intentionally does not expose any administrator link. Server authorization, not obscurity, enforces role access.
- Use verified settings for official phone, email, WhatsApp and address. Blank values stay unpublished.
- Test both desktop and mobile after edits.

The original approved logo remains in public/branding/integrity-consultancy-logo.webp. The optimized display derivative and illustrative photo are retained from the approved release.

## V3 editorial styles
- `src/styles/home/editorial.css`: magazine-style homepage, responsive art direction, section-specific scroll animation, hover effects.
- `src/styles/layout/editorial-chrome.css`: header, footer, PWA install control.
- `src/styles/pages/editorial-interior.css`: content, form and jobs styling.
- `src/styles/admin/studio.css`: collapsible navigation and Website Studio.
- `src/styles/welcome/welcome-screen.module.css`: cinematic full-viewport intro.
- `src/lib/site-config.mjs`: default structured editable content, theme fields and validation.

## Studio v3 additions

- Website Studio editor: `src/components/studio/` and `src/styles/admin/studio.css`.
- Global visual theme and motion: `src/styles/base/`; configured variables on the public layout.
- App installation: `src/components/layout/install-button.jsx`, `src/styles/layout/editorial-chrome.css`, `src/app/manifest.ts` and `public/sw.js` (see project tree for exact routes).
- Administrators can adjust supported colors, typography, motion, images and copy without changing CSS, using Website Studio.

## V5 active design layers
- `src/components/home/experience.jsx` and `banner-carousel.jsx`: new homepage and campaign carousel.
- `src/styles/home/enterprise.css`: V5 hero, full-frame photos, discovery and responsive homepage sections.
- `src/styles/layout/enterprise-chrome.css`: V5 header, announcement, social icons, footer contact strip.
- `src/styles/admin/enterprise-portal.css`: admin workspace/shell refinements; `src/styles/admin/studio.css` contains editor styles.
- `src/styles/faculty/portal.css`: profile wizard and faculty dashboard.
- `src/styles/welcome/welcome-screen.module.css`: cinematic light sweep and welcome interface.
- Earlier CSS files remain imported for shared pages and components; later V5 files apply overrides. Follow the import order in globals.css when making changes.

## V5.1 Prestige layers
- `src/styles/home/prestige.css`: navy hero, section density, example vacancies, consistent tiles, responsive layouts.
- `src/styles/layout/prestige-chrome.css`: unified header/footer, contact directory and social controls.
- `src/styles/pages/prestige-interior.css`: shared public route, form, job and auth styling.
- `src/styles/admin/prestige-workspace.css`: admin, employer and faculty workspaces, common tables/filters/fields/buttons and Studio grouped contact panel.
- `src/components/layout/contact-cards.jsx`: shared footer and enquiry-page contact cards.
These files are appended in globals.css and reuse the prior components. No utility framework has been introduced. Existing files remain to support the earlier shared layers and optional themes.

## V6
- src/styles/v6/corporate.css: final editorial design, wordmark, header, corporate hero, active-role strip and responsive rules.
- src/styles/v6/workspace.css: fixed-height dashboard navigation, independent sidebar scrolling, collapsed logo and Resume Centre styling.
- src/lib/site-config.mjs is the default configurable brand/CMS source. Published Studio theme values override defaults.
