# Mobile review: React, TypeScript and Expo

Use for changed mobile code and connected paths, with the common
[maintainability guide](clean-code.md). Verify the actual package/lockfile versions,
Expo configuration and existing conventions first; these references are not an
instruction to upgrade. Apply relevant checks, not every item to every component.

## State, effects and asynchronous work

- Give each state a clear owner/lifetime. Derive values from props/state when possible;
  do not mirror them through Effects or introduce a store without a concrete need.
- Effects synchronize external systems. Check dependencies, cleanup and stale closures;
  event-specific actions usually belong in event handlers. Do not suppress dependency
  warnings or add memoization everywhere to hide an unclear lifecycle.
- Trace overlapping requests, unmount, logout and account switches. A late response must
  not repopulate another session, clear a newer request's pending flag or overwrite edits.
  Cancellation and session/epoch checks have different roles; inspect the actual flow.
- Keep pending, failed, successfully empty and populated states distinct. Preserve drafts
  and duplicate-submit guards; success feedback must follow actual successful operations.

## Server state, types and navigation

- Query keys include inputs that change results and the existing account-isolation
  boundary. Verify invalidation, optimistic rollback and enabled conditions after writes;
  do not rewrite the project's cache policy merely to follow a generic example.
- TypeScript types/assertions do not validate HTTP, storage or route inputs at runtime.
  Check the existing validation boundary, nullability and date parsing. Avoid `any`,
  non-null assertions and casts that conceal uncertain states; do not add a validation
  framework for already verified internal values.
- Verify Expo Router routes/params, back/reselect behavior and state retention. Preserve
  existing chat/diary drafts and blocked navigation during saves. Local calendar dates
  must not shift through an accidental UTC conversion.

## Cross-platform interaction and layout

- Use existing colors, typography, spacing and semantic buttons; read the
  [brand reference](brand-colors.md) when visual behavior is affected. Avoid component
  duplication and new native-only assumptions without checking Web compatibility.
- Trace Safe Area ownership, keyboard avoidance, tab/FAB overlap, scroll position and
  changing viewport size. Check small screens, long text and larger accessibility fonts.
- Preserve accessible roles, labels, selection/disabled states, focus and keyboard input.
  Keep useful touch targets even when the visible icon is small. Honor Reduce Motion.
- Examine lists for stable identity, bounded rendering and appropriate virtualization.
  Demand memoization/performance changes only with a concrete rendering or workload cost.
- Web/Chromium results do not prove iOS/Android native or Safari/PWA behavior. Distinguish
  shared-code inspection, exports/builds, browser interaction and real-device execution.

## Verification

Select existing unit/API/UI scenarios for the changed behavior and failure cases.
Check tests exercise effects users can observe, not merely source text or component
shape. Mock API success is not proof of server authorization or cache isolation.
Use `npm run typecheck`, `npm run lint` and relevant scripts in the mobile package;
inspect scripts before execution and report missing services/platform coverage honestly.
Do not require all device suites for a type-only change or install a new test framework.

## Official references

Read only sections relevant to the finding, applying the repository's locked versions.

- [React: You might not need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
- [React: Effect dependencies and cleanup](https://react.dev/reference/react/useEffect)
- [TypeScript: type assertions have no runtime checking](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)
- [TanStack Query: query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
- [TanStack Query: invalidation from mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations)
- [Expo Router: navigation](https://docs.expo.dev/router/basics/navigation/)
- [Expo: Safe Areas](https://docs.expo.dev/develop/user-interface/safe-areas/)
- [React Native: accessibility](https://reactnative.dev/docs/accessibility)
