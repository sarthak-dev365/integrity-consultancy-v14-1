# Neon hosted PostgreSQL
Use a client-owned Neon project and a dedicated staging branch first. The code supports a hosted Neon PostgreSQL connection using @neondatabase/serverless Pool and Drizzle parameterised SQL. Better Auth manages its own schema migrations; the recruitment domain uses indexed typed-by-kind records with JSON payloads.

1. Save .env.example as .env.local without overwriting an existing working file. Configure IC_MODE=production, a valid HTTPS APP_URL for staging, a newly generated strong AUTH_SECRET, DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct/migration connection). Never paste actual secrets in chats, screenshots or Git.
2. Use a separate migration role if available; restrict runtime DB privileges after migration. Run npm run db:migrate. This is idempotent and seeds reference categories/subjects.
3. Run npm run admin:create only for a new administrator and choose a unique strong password. No public admin registration.
4. Check /api/health using the staging application; test authentication, CRUD, anonymous and cross-user document access, duplicate registrations and parallel applications, and backup/restore before deploying. PostgreSQL connectivity and concurrency have NOT been verified in this delivery.
5. The schema is compatible by design, not by completed live test. Database indexes, pool limits, data integrity and migration rollback need staging verification. Use independent export and retention policies.
