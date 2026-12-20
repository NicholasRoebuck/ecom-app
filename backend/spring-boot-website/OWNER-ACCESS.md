# Store administration with Auth0 RBAC

Admin access requires the exact manage:store permission in an Auth0 API access token. Auth0 is the source of role assignments. Localhost and Render use the same permission policy when configured with the same tenant and API audience.

## One-time Auth0 setup (before deploying the updated backend)

1. Open Auth0 Dashboard > Applications > APIs. Select the API whose Identifier matches auth0.audience and the frontend auth0Audience. This project's existing identifier is http://localhost:8080; it is an API identifier, not a network address, and should not change merely because hosting changes.
2. Under Permissions, add manage:store with a description such as Manage store listings and departments.
3. Under Settings > RBAC Settings, enable Enable RBAC and Add Permissions in the Access Token, then save. Do not rely on a roles claim or scope alone; the backend requires the permissions array.
4. Open User Management > Roles, create Admin, and add manage:store from the correct API to the role.
5. Open User Management > Users, select the intended account (for example test@email.com), and assign Admin. Confirm the account's login connection and user ID if more than one account shares the email. Repeat for additional authorized administrators.
6. Sign out of the storefront and sign back in to obtain a fresh API access token. Existing cached tokens do not gain new permissions automatically.
7. Restart the local backend to load the new code, or deploy the updated Render build. Check /admin as an assigned admin and as a separate ordinary customer.

Official instructions:
- [Enable RBAC and include permissions](https://auth0.com/docs/get-started/apis/enable-role-based-access-control-for-apis)
- [Manage roles](https://auth0.com/docs/manage-users/access-control/configure-core-rbac/roles)

## Backend and frontend configuration

The backend still requires spring.security.oauth2.resourceserver.jwt.issuer-uri and auth0.audience. The frontend Auth0 domain, client ID, and audience must correspond to that tenant/API. In the Render preview, AUTH0_ISSUER and AUTH0_AUDIENCE configure the backend's existing settings. See application-render-preview.properties and the frontend README for the deployment configuration.

OWNER_SUBJECT, APP_OWNER_SUBJECT, app.owner.subject, and app.owner.issuer no longer grant access. Remove obsolete settings from your hosting configuration when convenient. No database migration is required. Keep the existing issuer/subject fields on orders: those identify customer ownership and are unrelated to admin roles.

Never grant admin access based on email, local storage, URL parameters, arbitrary request headers, or an unverified browser role. The backend validates JWT signature, expiry, issuer, and audience before checking manage:store. Missing permission denies access, including for the former configured owner ID.

## Daily administration

Grant or remove Admin through Auth0. Do not edit application configuration for individual administrators. API access tokens contain a snapshot of permissions: assignment/removal affects newly issued tokens, while an existing token may remain usable until it expires. Choose an appropriate API access-token lifetime for the business; do not promise instant revocation of existing JWTs.

The storefront shows Admin only after the backend confirms access. If verification fails because the server is unavailable, the account menu offers Retry admin access. Authentication failures offer sign-in again; forbidden users cannot enter administration. Direct /admin visits also check the backend and offer a retry when unavailable.

The legacy internal OwnerAccess class and {"access":"owner"} response are retained for compatibility; neither is an Auth0 role name. The required permission is manage:store.

## Verification

- Assigned administrators can open /admin and manage listings/categories.
- A second administrator works without any per-user backend configuration.
- A customer with the same email, an Admin roles claim alone, or only a scope string cannot administer the store.
- Missing/incorrect permissions, wrong API audience, and wrong issuer deny access.
- Anonymous, invalid, and expired tokens cannot access protected endpoints.
- All methods under /api/admin/** remain protected, including future endpoints.
- A backend outage is distinguishable from denied access and can be retried.
- Public catalog and customer order ownership retain their existing behavior.

Tests use disposable identities and databases. Real Auth0 role assignment and sign-in must also be checked after the dashboard setup; automated tests do not configure your tenant.
