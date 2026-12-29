# Integrity Consultancy — maintenance instructions

- This project is Next.js App Router, React and plain, modular custom CSS. Read the relevant installed Next.js documentation under node_modules/next/dist/docs before changing framework conventions.
- Keep each style section in src/styles; do not collapse custom CSS into a single large globals.css or introduce utility-framework dependencies without approval.
- Keep approved logo and existing welcome animation unless changes are requested.
- Do not expose Admin Login in public header, mobile menu or footer. Direct /admin and /admin/login are supported. Preserve server authorization on all private data actions.
- No fake contacts, statistics, partner institutions, testimonials or live credentials.
- Never package .private, real resume files, .env.local, keys, secrets, node_modules, .next or QA data.
- Before delivery, run lint, typecheck, unit tests, build and relevant disposable local integration checks. Report what was actually verified; production services require separate testing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
