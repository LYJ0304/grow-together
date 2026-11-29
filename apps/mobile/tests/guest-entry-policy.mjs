import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
assert.match(read('../app/index.tsx'), /motion\.navigate\('\/main'\)/);
assert.match(read('../app/_layout.tsx'), /<Stack\.Screen name="\(tabs\)" \/>/);
assert.match(read('../app/(tabs)/main.tsx'), /<GuestHome/);
assert.match(read('../app/(tabs)/(records)/diary.tsx'), /<GuestDiary/);
