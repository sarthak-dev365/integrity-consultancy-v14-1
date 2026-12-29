# Private Cloudflare R2
Create a private bucket (no r2.dev public access and no public custom domain). Issue a bucket-scoped object read/write S3 API credential; place it only in deployment secrets. Set STORAGE_PROVIDER=r2 and R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY. The account ID is the 32-character hexadecimal account identifier. Do not expose secrets through NEXT_PUBLIC variables.
Allow CORS PUT from the exact HTTPS public and admin origins (and localhost only in a separate test bucket). Example policy, replacing the domains with real ones:
```json
[{"AllowedOrigins":["https://www.example.com","https://admin.example.com"],"AllowedMethods":["PUT"],"AllowedHeaders":["Content-Type"],"MaxAgeSeconds":600}]
```
The browser uploads via short-lived signed PUT URLs directly to incoming/<UUID>. The app verifies size, type and scanner approval, then creates a distinct clean/<UUID> object before committing DB metadata. Configure a lifecycle rule to expire incoming/ after one day; do not expire clean/ until the business retention policy is approved. Expired upload-ticket rows need periodic maintenance. Configure storage monitoring and reconcile orphan objects against DB; do not indiscriminately delete clean objects.
Set HTTPS MALWARE_SCAN_URL and MALWARE_SCAN_TOKEN with your trusted malware scanner. See storage.mjs for its precise request and response protocol. Optional RESUME_EXTRACT_URL and RESUME_EXTRACT_TOKEN must point to an independently vetted private extractor; POST raw bytes and return JSON {"text":"..."} after scanning. Do not send real candidate personal data to an unapproved service.
Verify with synthetic PDFs/DOCX in a staging bucket: upload from both domains, verify unauthorized access denied, inspect file replacement and deletion, retry duplicate/archive operations, scan rejection and cleanup. Verify CORS and signed content length with actual target browser. No production R2 connection has been tested here.

Reference: https://developers.cloudflare.com/r2/buckets/cors/
Vercel streaming responses and request/response size constraints: https://vercel.com/docs/functions/streaming-functions and https://vercel.com/docs/functions/limitations. Validate the actual deployed browser upload/preview and platform runtime limits, especially at 25 MiB.

## V7 private demo lectures
MP4/WebM, 50 MiB maximum and three active uploads per faculty. Scan/type/size verification and clean-object promotion apply to video too. Test the configured scanner's size limits, response time, cloud function memory/duration and signed uploads using genuine MP4/WebM. Test authorization and range/seek in a supported browser. Do not grant public access to clean objects or log signed links. For larger assets, introduce a separately tested asynchronous streaming scanner and multipart upload workflow; this release uses bounded finalization and is not an unlimited video platform.
