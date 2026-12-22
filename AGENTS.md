# GrowTogether development rules

1. Prefer readable, maintainable code over cleverness.
2. Do not add abstractions or infrastructure before a concrete requirement needs them.
3. Keep mobile, API, and worker responsibilities independent.
4. Keep the worker provider- and feature-neutral; it is not a RAG-only component.
5. Do not prebuild unrequested features, directories, or placeholder classes.
6. Keep secrets out of source control; document required environment variables in `.env.example`.
7. Use TDD (RED → GREEN → REFACTOR) for behavior changes, including direct
   implementation requests outside `start`. Add focused tests for non-trivial
   behavior; follow the [TDD procedure and exceptions](.harness/conventions.md#tdd).
   Choose API test scopes using the [API test organization](.harness/conventions.md#api-test-organization) rules.
8. Prefer official documentation and stable releases.
9. Minimize service-to-service coupling; use `contracts/openapi.yaml` for API contracts.
   Update it alongside external API behavior changes; when affected or uncertain,
   follow the [contract sync procedure](.harness/references/openapi.md).
10. Preserve module boundaries when extending the system.
11. Apply the [maintainable code and Spring API guide](.harness/references/clean-code.md)
    when implementing, refactoring or reviewing changed code. Prefer clear responsibilities
    and verified invariants over mechanical method/class splitting.

## Mobile visual rules

Before changing mobile colors or adding screens, read the
[brand color reference](.harness/references/brand-colors.md). Use semantic tokens
from `apps/mobile/src/theme/colors.ts`; preserve the `mobile/v0.1.0` palette and
its bright coral/peach visual balance. Buttons use semantic action variants from
`src/theme/buttons.ts`: `primary` for the main submission/next/save action,
`secondary` for peach supporting actions, `tertiary` for neutral back/cancel/close,
and `destructive` for real deletion (`destructive-confirm` is its solid confirmation
treatment). Choose by action meaning, never by color count or list index. Keep one
primary emphasis per visible action group. Preserve `brand` for icons/checks/logo
and use dark `primary` selectively for main actions, focus and narrow indicators.

## Harness workflow

The repository skills live in `.harness/skills/`. `.agents/skills/` links to
those directories for Codex discovery; keep one copy of each skill.
Read the selected SKILL.md before using it. If a global skill has the same name,
use the repository skill linked below for this workflow.

| Request | Skill | Result |
| --- | --- | --- |
| `plan <task>` or `$plan <task>` | [plan](.harness/skills/plan/SKILL.md) | Plan shown in the conversation; no files or implementation by default |
| `raise` or `$raise` | [raise](.harness/skills/raise/SKILL.md) | GitHub issue from the selected conversation plan and latest corrections |
| `start <issue-number>` / `start <task-description>` (also `$start`) | [start](.harness/skills/start/SKILL.md) | Implement an issue or a described task in a separate worktree |
| `$release`, `$release prepare`, `$release publish <PR_NUMBER>`, `$release status` | [release](.harness/skills/release/SKILL.md) | Inspect, prepare or publish approved app releases; never deploy |
| `ship` or `$ship` | [ship](.harness/skills/ship/SKILL.md) | Validate, commit, push, create/update PR; preserve the environment until verified merge |
| `local-review [staged\|<base>]` (also `$local-review`) | [local-review](.harness/skills/local-review/SKILL.md) | Review local changes; show Korean findings only in the conversation |
| `review 1321` or `$review 1321` | [review](.harness/skills/review/SKILL.md) | Review PR correctness, safety, and code quality; publish Korean summary and inline comments |

These are agent requests, not shell commands. `/plan`, `/raise`, `/start <issue-number>`,
`/start <task-description>`, `/ship`, `/local-review [staged|<base>]`, and
`/review 1321` in user messages route to the same skills; they do not register
new native slash commands. Select a conversation plan when multiple plans exist.

Use [harness conventions](.harness/conventions.md) for issue/PR formatting,
branch names, checks, and failure handling. `plan → raise → start <number> → ship`
is the usual sequence; an existing issue can go directly to `start`. Alternatively,
`start <task-description> → ship` implements a described task without automatically
creating, looking up, or assigning an issue.
Each SKILL.md describes the complete workflow and its own input/output boundary.
The handoff is issue requirements or a described task in the conversation →
actual task checkout, scope, completion criteria and verification results → PR
publication with environment retained → verified merge/cleanup results on a later
invocation. No local plan file or separate status store is required.
Invoke only the requested stages; explicitly combined requests can proceed
through those stages without asking again. Standalone `plan` does not write
files or publish. `start` implements and verifies; `ship` commits/pushes/publishes.

`review <PR-number>` independently reviews an open PR and authorizes posting a
GitHub `COMMENT` review with a Korean summary and inline findings. It assesses
correctness, safety, and Clean Code with concrete evidence and improvement
directions. Follow-up can use `ship → review <PR-number> → fixes → ship`;
ship never runs review automatically. Review does not edit code, approve,
request changes, merge, or clean up the retained environment. Its skill defines
snapshot verification, duplicate prevention, and publication failure handling.

`local-review` independently reviews working-tree changes, `local-review staged`
reviews only the index, and `local-review <base>` reviews committed merge-base-to-HEAD
changes. It reports Korean findings in the conversation only; no GitHub publication,
code edits or commits. Both review skills select the [mobile](.harness/references/mobile-review.md)
and [worker](.harness/references/worker-review.md) guides only for affected domains,
alongside the common/Spring guide. Use `local-review → manual fixes → local-review`
for handwritten work; neither review mode is an automatic ship gate.

- `start` uses the latest remote `main` for new tasks unless another base
  was requested. Resume existing task branches/worktrees with their established
  base and PR target, preserving unrelated local work. If an old base was deleted,
  resolve the intended target from current GitHub state and user instructions;
  do not recreate the base or silently retarget/rebase the task.
  Honor an explicitly requested task checkout and return its actual branch/path
  and primary/linked status in the handoff. Do not mistake an old detached
  worktree for the active task after the user moves work to another checkout.
- General task PRs target `main` and use squash merge. `main` is the only
  long-lived branch; temporary task/release branches and separate worktrees remain.
  `staging` and `production` name deployment environments, not branches.
  See harness conventions for explicit base exceptions and merge authorization.
- `ship` stages only task files and reports validation evidence. Failed required
  checks must be fixed before publishing; missing prerequisites must be disclosed.
- `raise` and PR publication through `ship` apply one type label and all relevant
  domain labels (`mobile`, `api`, `worker`, `harness`, `contracts`). Create only
  missing required labels; preserve existing label settings and unrelated labels.
  Follow conventions for classification, repeat runs, and result verification.
- For issue-number tasks, `start` assigns the issue before implementation, using
  explicitly requested GitHub login(s) or the authenticated user by default.
  Preserve existing assignees,
  add only missing users, and verify assignment; report failures before proceeding.
  Description tasks use `<type>/task-<slug>` and sibling `<repo>-task-<slug>`
  worktrees, skip issue operations, and hand off scope in the conversation.
  Their PRs derive labels from the final changes and omit issue-closing references.
- Write issue titles as `<type>(<scope>): <한글 설명>` and issue bodies in Korean.
  Write PR titles as `<type>(<scope>): <English description>` and PR bodies in Korean.
  Keep code, commands, paths, URLs, and identifiers in their original form.
- Write commit messages in English using `<type>(<scope>): <description>`;
  follow harness conventions for types and scope.
- After push and PR creation/update, preserve the linked task worktree and its
  review/development environment for follow-up and conflict resolution. Report
  `awaiting merge; environment retained` with the actual branch/path.
- Clean up only after verifying the associated PR is `MERGED` and its merge commit
  is present on the fetched target branch. A separate merge request, or a later
  `ship` invocation after an external merge, can perform this check and cleanup.
  `ship` alone never authorizes merging or auto-merge. A merged PR takes the
  cleanup-only path; do not publish again or create a replacement PR.
- Before post-merge cleanup, verify the final PR head against the local task HEAD,
  then inspect tracked, untracked, and ignored files. Remove only the regenerable
  directories allowed by the ship skill and the clean linked task worktree with
  `git worktree remove`, from a retained worktree. Preserve unpublished/post-merge
  work, dirty/locked worktrees, secrets, local settings, and other protected data;
  never force-remove them. Only allowlisted regenerable directories may be removed.
- A task branch in the primary checkout can be shipped there when explicitly
  requested. Retain the primary worktree and report cleanup as not applicable;
  never publish `main` as the task branch.
- Keep task branches for PR follow-up. Never remove the primary or `main`
  worktree. Merge, deployment, maintained-branch updates, and branch deletion
  require a separate request. Preserve existing worktrees and local data;
  a single long-lived branch does not authorize bulk cleanup.

## Release lifecycle

Use the repository [release skill](.harness/skills/release/SKILL.md) for release
requests. It is separate from general issue implementation/shipping. Release
branches start at a pinned `main` commit verified in the staging environment;
Release PRs target `main`, using squash when compatible with repository protection.
There is no branch-promotion step. Recheck the final Release PR merge SHA in
staging before publication; pre-version QA alone does not cover that new commit.

Require separate explicit approval for the version plan before manifest edits,
for PR merge, and for tag/Release publication. A mode invocation alone is not
approval. All app tags reference the verified merge SHA. Release execution creates
no Issues/Project items and never changes deployment environments or workflows.
GitHub Actions/providers handle deployment; tags do not prove deployment success.
Staging validates selected `main` commits. Production targets independently approved
`mobile/vX.Y.Z`, `api/vX.Y.Z`, or `worker/vX.Y.Z` releases, never moving main HEAD.
This policy does not configure CI/CD or provider triggers.
