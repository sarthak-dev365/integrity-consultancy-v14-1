# Integrity V13 — Backblaze B2 private storage (staging first)

This patch adds the `b2` provider alongside the existing R2 and local development providers. It does not change PostgreSQL schema, website design, or existing records. Existing R2 metadata retains its provider; reading it still requires the R2 credentials. No files are copied from one provider to another. Do not switch providers with unfinished upload tickets. A ticket records the selected provider and is rejected if the provider changes.

## Account / no payment method

Use the existing private **integrity-consultancy-v13-staging** bucket in region **us-east-005**, endpoint **https://s3.us-east-005.backblazeb2.com**. Check account-specific Caps & Alerts and invoices. The provided screenshot showed $0 storage/download caps, 10 GB capacity, 1 GB/day download, 2,500/day each Class B and C. Do not add a billing method, raise caps, or enable paid features without owner approval. Limits can interrupt service; they are not a promise of unlimited free operation. Account region is US East, so get client approval for cross-border candidate data storage and test latency before live use.

Use a standard, bucket-scoped Read and Write key (not the account's master key). No global bucket listing needed. Store actual keys only in an ignored private file or deployment secrets; never in Git, chats, screenshots, URLs or NEXT_PUBLIC variables. Use a separate key and bucket for production, revoke expired/unused keys.

## 1. Isolated B2 connection test before enabling the app

Set the following variable names in the already-created, ignored `.env.b2.local`:

```dotenv
B2_BUCKET=integrity-consultancy-v13-staging
B2_REGION=us-east-005
B2_ENDPOINT=https://s3.us-east-005.backblazeb2.com
B2_ACCESS_KEY_ID=
B2_SECRET_ACCESS_KEY=
```

On Windows CMD:
```cmd
git check-ignore .env.b2.local
git ls-files -- .env.b2.local
node --env-file=.env.b2.local scripts/b2-check.mjs
```

Only the first command should print the private filename. The script refuses any different bucket/region/endpoint. It writes two tiny versions of one random synthetic object, verifies signed download, denies unsigned access, checks versions, deletes them by version ID and verifies absence. It has no DB access and never handles candidate data. It does not configure or validate the malware scanner or browser CORS. No actual B2 credentials were available when the patch was prepared, so this live test is required. If cleanup fails, the script names only its random synthetic incoming object for safe manual cleanup; don't delete all files in the bucket.

## 2. Lifecycle and CORS (before browser upload)

Keep the bucket private and encryption enabled; no public endpoint, public access or public CDN. Under Lifecycle Settings create a custom rule for **incoming/** only: daysFromUploadingToHiding=1, daysFromHidingToDeleting=1. Do not set a broad rule that expires clean/ or all objects. B2 cleanup runs daily; expect a delay, and inspect abandoned versions. This matters because a signed PUT can be replayed within its TTL, including after a completed ticket. Clean keys are created separately and never exposed as PUT URLs.

S3-compatible CORS: allow PUT with Content-Type from the exact staging app origin(s), not '*' or every HTTPS origin. Use http://localhost:3000 only on the staging bucket while testing locally. For separate production public/admin origins set the exact verified HTTPS origins instead. Use the UI if it supports S3 rules, or the S3 PutBucketCors API with a dedicated configuration credential. Do not expand your runtime key's permissions just to change a bucket setting. Check preflight and actual browser uploads before launch.

## 3. Scanner and application environment

Keep malware scanning mandatory. Configure a trusted HTTPS MALWARE_SCAN_URL and MALWARE_SCAN_TOKEN; POST raw bytes with bearer token and application/octet-stream; require JSON { "clean": true }; errors fail closed. The scanner must accept the intended maximum file sizes, including 50 MiB video, within the actual platform time/memory limits. No fake scanner or bypass. Verify rejection with harmless scanner test patterns, approved for the scanner. Never send real candidate PII to an unapproved provider. SMTP is separately required by production-check.

After the isolated test, in the staging runtime environment set STORAGE_PROVIDER=b2 with the five B2 variables above, preserving existing Neon URLs and auth secret. Keep .env.local local-dev unchanged; avoid npm scripts that load .env.local when testing the cloud. Always specify the correct staging env, e.g. node --env-file=.env.neon.local --env-file=.env.b2.local scripts/production-check.mjs (set STORAGE_PROVIDER=b2 in the staging env only after confirmation). Do not migrate the already-initialized staging database again for this patch.

## 4. Retention and release gates

B2's unversioned DELETE creates a delete marker, so the cleanup routine lists exact object versions and deletes each with versionId. It bounds work/time and fails if completion is uncertain. Review failed tickets, cleanup audit entries and orphan objects. The existing admin/faculty delete controls use reversible database soft-deletion; they do not permanently erase files. Keep that behavior for restore, and implement a separately approved retention/purge policy for genuine erasure; never automatically expire all clean objects. Account-level storage caps must be monitored, especially large videos and retained versions.

Before production: test synthetic resume and demo upload from the actual target browser, signed playback and range/seek, unauthorized access from different accounts, expiry/replay, failed scan, replacement and rollback, deletion and restore, orphan cleanup, DB concurrency and backup/restore, SMTP and registration. Use separate production bucket/credentials, HTTPS public/admin projects, and no real candidate data until scanner/privacy and security tests pass.

References:
- https://www.backblaze.com/docs/cloud-storage-application-keys
- https://www.backblaze.com/apidocs/s3-list-object-versions
- https://www.backblaze.com/apidocs/s3-delete-object
- https://www.backblaze.com/apidocs/s3-put-bucket-cors
- https://www.backblaze.com/docs/cloud-storage-configure-and-manage-lifecycle-rules
- https://www.backblaze.com/docs/cloud-storage-data-caps-and-alerts
