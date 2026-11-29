import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
assert.match(read('../app/index.tsx'), /motion\.navigate\('\/welcome'\)/);
assert.match(
  read('../app/_layout.tsx'),
  /<Stack\.Protected guard=\{hasAccess\} redirectTo="\/welcome">/,
);
assert.doesNotMatch(read('../app/preview.tsx'), /useAuth|useQuery|fetch\(/);
