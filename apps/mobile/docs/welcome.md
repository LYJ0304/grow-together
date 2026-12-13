# Login entry

Signed-out launch keeps the existing line drawing, then replaces `/` with `/login`.
The completed emblem travels to the measured login emblem in 420ms. Both anchors
use the same SVG and aspect ratio. Only the overlay emblem is visible during
travel; the heading, description and form reveal progressively beneath it.

Direct `/login`, signup returns and logout show the settled form without replaying
the intro. Restored sessions go to `/main`. Reduced motion skips drawing/travel;
resize, navigation away and missing layout measurements release the overlay.

`/welcome`, `/app-name` and retired guest routes redirect to `/login`. Login has no
back button. Signup returns to login and preserves existing consent validation.
Legal draft links remain accessible from login; document approval is unchanged.

Checks: `test:login:entry`, `test:logo`, `test:auth`, `test:auth:ui`,
`test:auth:form`, `test:auth:form:ui`, typecheck, lint and web export.
