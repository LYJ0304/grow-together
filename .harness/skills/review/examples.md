# Review examples

Use these cases to check the review criteria without posting comments. For each
case, trace the cited paths at the same revision, identify the changed behavior
and compare the proposed finding with the evidence. The hypothetical edits below
are review inputs.

## Account boundary

Suppose [ScheduleService.findSchedule](../../../apps/api/src/main/java/com/growtogether/schedule/ScheduleService.java) changes from `findByIdAndUserId(id, userId)`
to `findById(id)` with no later owner check. Trace `ScheduleController.getSchedule`
from the JWT subject to the repository and compare the authenticated GET operation
and `ScheduleNotFound` in [OpenAPI](../../../contracts/openapi.yaml).

`[필수 수정]` At the changed lookup, explain that a signed-in caller can read a
different owner's schedule by ID. Restore the owner predicate and test that a
foreign ID returns 404. Check the shared update and delete paths under the same
finding. See `anotherUserCannotReadUpdateOrDeleteSchedule` in
[ScheduleApiTest](../../../apps/api/src/test/java/com/growtogether/common/exception/ScheduleApiTest.java).

## Validation at two boundaries

Compare [ScheduleValidator.validate](../../../apps/worker/app/features/schedule/validator.py)
in the Worker with the API's
[ScheduleGenerationService.generate](../../../apps/api/src/main/java/com/growtogether/schedule/recommendation/ScheduleGenerationService.java)
and [ScheduleBatchService.save](../../../apps/api/src/main/java/com/growtogether/schedule/recommendation/ScheduleBatchService.java). The Worker
checks generated candidates against its input. The API checks the returned preview
and rechecks confirmed candidates against current data under the owner lock.
A concurrent edit can invalidate a previously valid preview. Keep these checks.
Report a defect only if a changed path admits an invalid result or violates the
contract.

## Maintainability and preference

A local rename from `c` to `candidate` in the short mapping in
`ScheduleBatchService.save` warrants no finding on its own. If a change instead
copies the same API duration rule into two services, identify the two decisions
and the test cases that must change together. Use `[개선 제안]` to suggest sharing
the rule if both paths still agree. Demonstrate an accepted invalid interval
before reporting a correctness defect.

## Conflicting evidence

The [schedule guide](../../../apps/api/docs/schedule-generation.md) names
`schedule.duration_minutes` when describing V10. Compare
[V10](../../../apps/api/src/main/resources/db/migration/V10__add_todo_duration.sql)
and [V18](../../../apps/api/src/main/resources/db/migration/V18__rename_todo_to_schedule.sql). V10 added the
column to `todo` and V18 renamed the table. A note describing the current schema
can use `schedule`. If the note claims to describe a V10-only upgrade, explain
the mismatch and check the target version before classifying the impact. If that
version is unknown, record the uncertainty in the summary.
