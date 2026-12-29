# AWS Amplify option (hosting vs. managed database)

The code currently has local SQLite and Neon PostgreSQL runtime modes. It is not an AWS Amplify-native managed database integration. Do not assume an Amplify database project supplies a Neon-compatible URL. The Gen 3 managed database workflow uses its own authorization and connection/migration integration; port and test that provider before replacing Neon. Do not apply ordinary Neon migration commands to any existing AWS managed database.

If AWS Amplify is preferred for **hosting**, keep the tested application architecture and external Neon/R2 initially. Confirm the currently supported Next.js SSR adapter, Node 24/runtime, environment/secret management, build and server response limits in AWS documentation. The actual hosting integration is untested in this package. Use a staging account/branch, connect the private GitHub repository and configure the adapter according to the AWS-generated project configuration. For public and admin, use independent deployments and set IC_DEPLOYMENT=public/admin, APP_URL to each HTTPS origin, NEXT_PUBLIC_PUBLIC_URL to the public URL, and configure shared database/storage and auth secrets securely. Confirm runtime env availability separately from build env. Do not set secrets as NEXT_PUBLIC variables. Configure the purchased domain and admin subdomain in the AWS domain console, follow DNS verification instructions and validate certificate/redirects. Review the R2 and deployment runbooks for scan and upload requirements. Validate signed-upload finalization for maximum file size before opening registration.

A native AWS database migration is a separate integration task: implement the supported authorization/connection model, migrations and backup/restore in a disposable environment, then run the full recruitment and authorization suite against it. Only after staging passes should data be migrated. Free allowances are not a guarantee of zero monthly cost.

Official references:
- https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html
- https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html
- https://docs.aws.amazon.com/amplify/latest/userguide/custom-domains.html
