# Welcome and service preview

The signed-out launch completes to `/welcome`. The existing emblem, ActionButton,
AppHeader, SafeAreaView, and theme tokens form a shared mobile and web layout.
Welcome uses one column on phones and at larger text scales, and two columns on
wide screens. `/preview` follows an example day from a planned activity to
a diary entry and a follow-up chat. Each section’s heading, description, and example ease in together on their
first scroll into view. Sections already in view and reduced-motion sessions
render statically.
It offers back navigation to Welcome and an action to open the existing signup
form. It does not fetch account data or call AI.

The legal links show the existing versioned review drafts. See
[signup consent](authentication.md#signup-consent-review-draft) for publication
requirements. Expo static export generates the public routes, and the existing
Vercel clean URL setting handles direct navigation and refresh.

Run `npm run test:welcome:ui` and `npm run test:auth:required` against the web
export. The browser tests exercise responsive sizes, public links, route guards
and the optional legacy title transition. Native device and screen-reader
verification require the corresponding runtime.
