import assert from 'node:assert/strict';
import { activityCatalog, filterActivities } from '../src/lib/guest/catalog.ts';

assert.equal(filterActivities({}).length, 13);
assert.equal(
  new Set(activityCatalog.map(({ id }) => id)).size,
  activityCatalog.length,
);
for (const activity of activityCatalog) {
  assert(activity.steps.length >= 2);
  assert(activity.safetyNotes.length > 0);
  assert.notEqual(activity.summary, activity.steps[0]);
  assert.equal(activity.reviewedAt, undefined);
}
for (const [min, max] of [
  [0, 5],
  [6, 11],
  [12, 17],
  [18, 23],
  [24, 35],
  [36, 47],
]) {
  assert.equal(filterActivities({ age: { min, max } }).length, 3);
}
const partial = { ...activityCatalog[0], minAgeMonths: 29, maxAgeMonths: 47 };
assert.deepEqual(
  filterActivities({ age: { min: 24, max: 35 } }, [partial]),
  [],
);
assert.deepEqual(
  filterActivities({ age: { min: 24, max: 35 }, category: 'DAILY_HABIT' }),
  [],
);
assert.equal(
  filterActivities({ duration: 'up-to-five' }).length +
    filterActivities({ duration: 'six-plus' }).length,
  13,
);
assert.deepEqual(
  filterActivities({ age: { min: 24, max: 35 }, duration: 'six-plus' }).map(
    ({ id }) => id,
  ),
  ['block-house'],
);
console.log(
  'PASS complete age coverage, combined category and duration filters, and catalog integrity',
);

const { guideActivities, guideSituations, guideTimeLimits } =
  await import('../src/lib/guest/catalog.ts');
const toddler = { min: 24, max: 35 };
assert.deepEqual(
  guideActivities(null).map(({ id }) => id),
  ['picture-book'],
);
assert.deepEqual(
  guideActivities(toddler, 'quiet', 5).map(({ id }) => id),
  ['emotion', 'picture-book'],
);
assert.deepEqual(
  guideActivities(toddler, 'play', 10).map(({ id }) => id),
  ['block-house', 'picture-book'],
);
assert.deepEqual(guideActivities({ min: 0, max: 5 }, 'routine', 5), []);
assert(guideSituations({ min: 12, max: 17 }).includes('routine'));
assert(!guideSituations(toddler).includes('routine'));
assert.deepEqual(guideTimeLimits(toddler), [5, 10]);
assert.deepEqual(guideTimeLimits({ min: 0, max: 5 }), []);
