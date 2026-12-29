# V8 — Corporate Recruitment Enterprise
December 24, 2026. New version based on V7 application and the client's supplied reference screenshots. The original brand/logo, data model and recruitment routes are retained. The design is an original interpretation, not a pixel-matched HINDCO clone. Graphite/jade/brass editorial palette with dark text-led homepage and warm light hiring desk.

## New public design
- Text-led recruitment hero and scrollable, real-data live hiring desk. Featured/urgent notices remain driven by published, unexpired vacancies. No invented recruiters, salary or placement claims are seeded.
- Existing editable campaign carousel is available as an alternative: Website Studio > Homepage sections > Hero > Layout > Image Banner. Default is Recruitment Desk, in which campaign text changes with the existing banner controls. Hero and desk CTAs are editable. The separate live hiring ticker uses subject, city/state, salary, food and accommodation.
- User-controlled dark/light homepage appearance, header India time in IST and direct hiring/resume actions. The public interior uses a readable light form surface with the same branded chrome.
- Dark text-led audiences, service list, expertise, methodology and information sections. Optional images remain editable. By default placement statistics are hidden; enable the verified aggregate in Website Studio > Homepage sections > Outcomes > Show Statistics.
- Corporate contact footer, navigation, legal and community links. The new visual direction uses the already supplied and approved logo; any optional campaign/section photographs are the prior locally bundled ones.
- Public Help dock stays fixed relative to viewport on all public routes (not on private dashboards). It is a support link panel, not an AI chatbot, live-agent system or automatic WhatsApp messaging. Escape, outside click, close button and navigation close it. It exposes only the configured business phone/email/WhatsApp; sample placeholders are not connected.
- No payment, currency choice, price cards or billing functionality from the reference are reproduced.

## Admin Studio
Use the new Floating Help & support tab to change label, title, description, left/right placement, support links, enable/disable and show verified contact channels. Business contacts and social settings determine actual contact links. Admin can configure top India clock, theme switch, hero layout, desk headline/CTAs, audience and story image visibility, statistics display, navigation, banners, section ordering and content in the same draft/publish workflow. Existing V7 backend and private recruitment workflows remain in place.

## Local and production
Extract as a new project folder (do not overwrite V7 or its database). npm ci, npm run setup, npm run admin:create, npm run dev. Public /, admin /admin. For prior live data, first back up and test a separate staging database; existing content continues to hydrate into the new schema without automatic replacement. Do not reset existing content without review. Cloud integration notes and storage restrictions remain as documented in V7. AWS Amplify native managed Postgres still requires a separate integration. There is no third-party live chat platform, payment or external job portal integration. All real company history, institutions and outcomes must be approved before publishing.
