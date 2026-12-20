# Security review ? 2026-12-08

This is a review of the local working tree, available Git history, resolved dependencies, and local HTTP behavior. It is not a penetration test of Render, an audit of Auth0/Stripe account settings, or a guarantee that no other vulnerabilities exist. Changes are not deployed automatically.

## Confirmed issues and local fixes

- **High: anonymous category relationship writes.** An isolated integration test reproduced an unauthenticated PUT to a generated category relationship endpoint returning HTTP 204 and changing its parent. API security now explicitly allows public reads and known checkout POST routes, denies other API requests, and preserves owner-only admin authorization. Spring Data REST association writes are also disabled. Regression tests verify rejection and an unchanged database relationship.
- **High: secrets in Git history.** Historical application.properties files include a database password and a Stripe test secret key. The current local database password matches a committed historical value. The current local Stripe secret does not match the historical key inspected; this does not prove the old key is revoked. No secret values are recorded here. Ignoring a file or deleting it in a new commit cannot revoke credentials or remove older Git objects.
- **Local TLS private keys were tracked.** The frontend private key and backend keystore have been removed from Git tracking, while their local files remain intact. They still exist in history. Regenerate development certificates/keys and coordinate any history cleanup after rotating credentials. Render-managed TLS uses separate certificates.
- **Local credentials could enter ordinary backend JARs.** Maven packaging now excludes application.properties, application-local files, keystores and private keys. Both ordinary and preview artifacts are checked. An ordinary packaged JAR must receive configuration externally; local Maven development still uses the existing ignored configuration.
- **Dependency updates.** Spring Boot moved from 3.5.7 to 3.5.16, with Tomcat 10.1.62, Jackson BOM 2.21.9 and Log4j 2.26.1 overrides for security fixes newer than its dependency BOM. Compatible npm fixes were applied without forcing framework-major updates.
- **Browser/API hardening.** API authentication is stateless. Responses use no-referrer plus a limited CSP restricting base URLs, embedded objects and framing. This CSP is not a full script-source policy.

## Required before real production use

1. Rotate the exposed database credential and revoke any still-active historical Stripe test keys. Update local/provider secrets accordingly. The developer does not need to paste secret values into chat. Restrict database grants and network reachability; MySQL currently listens on all local interfaces, but firewall/internet exposure was not established.
2. Commit/review/push and redeploy the security changes. Existing Render deployment behavior has not been independently checked and does not receive these fixes until deployed. Never use the disposable H2 preview for real orders.
3. Upgrade Angular 17 and its build environment to a supported release. After compatible fixes npm reports **67 affected package entries**: 3 critical, 19 high, 41 moderate and 4 low. The production dependency subset reports **12 entries**: 0 critical, 4 high, 7 moderate and 1 low. The three critical entries are build/tooling dependencies (piscina, tar, websocket-driver); severity counts do not establish exploitability of the deployed storefront. Framework findings still require a supported-version migration. Node 18 locally and Node 20 in the frontend Docker build stage should be updated as part of that migration.
4. The final OSV scan checked 87 deployment dependencies and found three advisory matches in spring-web and spring-webmvc (both 6.2.19). Resolve the remaining Spring Framework version findings through a supported upgrade. The remaining spring-web/webmvc advisories concern EscapedErrors, SSE view fragments and XsltView; no use of those features was found in this application. Do not treat version-only scanner matches as demonstrated remote exploits, or leave the old framework indefinitely.
5. Add checkout abuse protection before real commerce: anonymous review requests reserve stock before payment and there is no application-level rate/bot protection. An attacker can repeatedly reserve stock, create unpaid orders and consume service resources. Decide purchase/reservation limits and add rate limits/bot controls appropriate to the deployment. Existing 30-minute expiration and inventory locking prevent overselling but do not prevent this abuse.
6. Verify Auth0 allowed origins/callbacks, owner identity, account protection, Render environment values, and Stripe webhook/test settings in the actual provider dashboards. These were not accessible in this review. A full script CSP and request-size/rate limits remain hardening work.

## Checks performed

- Backend: **130 tests, no failures/errors, 1 skipped** (live Stripe sandbox recovery requires its external configuration).
- Frontend: **249 passing tests**, preview production build successful with bundle/style budget warnings.
- Render preview integration checks and package build pass. An independently started packaged server returns 401 for anonymous category relationship writes, admin listings and customer data; browser security headers are present.
- Ordinary and preview JARs exclude local configuration/private keys; patched dependency versions are inspected in the deployment artifact.
- Existing coverage includes ownership separation, owner-only administration, pricing validation, inventory reservation/concurrency, payment reconciliation/idempotency, and webhook signature checks. Provider sign-in and a real Stripe transaction were not run by this review.
- Tracked-file secret scan: 6,665 paths checked before key untracking, plus targeted historical credential checks. Pattern-based scans can miss credentials and are not proof that all history is clean.

Private generated evidence is stored under backend/spring-boot-website/target/security-* (ignored by Git), including dependency reports and test/build logs. Do not publish raw local application logs or credentials.

The separate outer frontend/package-lock.json audit reported zero findings. Existing tracked vendored node_modules are not used by the Render build; removing them from version control is separate repository cleanup.

Sources: [Angular support policy](https://angular.dev/reference/releases), [OSV vulnerability database](https://osv.dev/), and npm audit against the resolved lockfile. Dependency findings are a snapshot and must be checked again when versions change.
