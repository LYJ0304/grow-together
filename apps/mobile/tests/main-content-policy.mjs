import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const main = read('app/(tabs)/main.tsx');
assert(
  !main.includes('HomeQuickAdd'),
  'main must not offer navigation through quick add',
);
assert(
  !main.includes('HomeQuestionEntry'),
  'main must not offer chat navigation',
);
assert(!main.includes('router.'), 'main must not navigate to another page');
assert(main.includes('onToggle='), 'schedule completion must remain available');
for (const path of [
  'app/(tabs)/(records)/calendar.tsx',
  'src/components/calendar-schedule-day.tsx',
]) {
  assert(
    read(path).includes('CalendarEmptyState'),
    path + ' must use the shared empty state',
  );
}
console.log('PASS main content policy and shared calendar empty states');
