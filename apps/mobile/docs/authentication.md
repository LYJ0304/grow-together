# Mobile authentication

Mobile authentication connects signup/login/refresh/logout. Native builds store the
token pair in Expo SecureStore. Web uses `sessionStorage`: same-tab reloads restore
the session, closing the tab ends persistence, and tokens are accessible to page
scripts. Persistent browser sessions with HttpOnly cookies need a separate server
contract. Avoid duplicating an authenticated tab: browsers may copy sessionStorage,
and refresh-token reuse revokes the session.

Startup validates saved sessions with refresh before showing account screens.
Connectivity failures preserve credentials and offer retry or public browsing. Refresh requests
are serialized and never automatically retried. A response lost after server-side
rotation may require login again. Logout clears local credentials and query caches
immediately, then attempts server revocation. If unreachable, Welcome warns
that the server session may remain until expiry. Storage deletion failure blocks
access and offers another logout attempt. Device-local diaries remain preserved;
their server migration/account ownership is tracked in [#71](https://github.com/LYJ0304/grow-together/issues/71)/[#72](https://github.com/LYJ0304/grow-together/issues/72).

The launch logo leads to Welcome for users without a valid session. Welcome,
the static service Preview, legal drafts, and authentication forms are public.
App tabs and all account routes require an authenticated session. The preview
uses local examples without requests to the API or Worker. Session restoration
and successful sign-in lead to Main, while logout returns to Welcome. Signup
preserves the existing confirmation and sign-in flow.

The authenticated home shows a child registration card when a profile is missing.
Recommendations prompt for a child profile when needed and return to the selected
date after registration. Manual plans and entries are available without a child
profile. See [child onboarding](child-onboarding.md).

For API URL and authentication settings, see [mobile development](development.md).

## Signup consent (review draft)

Signup keeps the existing required name and adds explicit terms/privacy consent
and document versions. Consent defaults to unchecked. Document views preserve the
form and do not grant acceptance. Web checkboxes support Space; native uses the
same React Native layout and accessibility state.

The current documents in `src/lib/features/auth/signup-consent.ts` are review-only
(`review-1`, no effective date). Do not publish them as approved policies. Server
versions must be explicitly configured; missing approval configuration rejects
new signup with `LEGAL_DOCUMENTS_UNAVAILABLE` while login remains available.

See [the API rollout and document approval checklist](../../api/docs/signup-consent.md)
for required operator information, version coordination, existing-client behavior,
and test-only configuration. OAuth and existing-member reconsent are out of scope.
