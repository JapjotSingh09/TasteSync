import { strict as assert } from 'node:assert';
import { QUESTIONS, QUESTION_IDS } from '../src/data/questions';
import {
  calculateMatch,
  compatibility,
  validateRatings,
} from '../src/utils/calculateMatch';
import type { RatingMap } from '../src/types';

const fill = (value: number | ((index: number) => number)): RatingMap =>
  Object.fromEntries(
    QUESTION_IDS.map((id, index) => [id, typeof value === 'number' ? value : value(index)]),
  );

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
};

console.log('\nTasteSync algorithm verification\n');

test('exactly 20 predefined items with 7 food / 7 movies / 6 places', () => {
  assert.equal(QUESTIONS.length, 20);
  assert.equal(QUESTIONS.filter((q) => q.category === 'food').length, 7);
  assert.equal(QUESTIONS.filter((q) => q.category === 'movies').length, 7);
  assert.equal(QUESTIONS.filter((q) => q.category === 'places').length, 6);
  assert.equal(new Set(QUESTION_IDS).size, 20);
});

test('validates complete rating sets only', () => {
  assert.equal(validateRatings(fill(3)), true);
  const missing = fill(3);
  delete missing[QUESTION_IDS[0]];
  assert.equal(validateRatings(missing), false);
  assert.equal(validateRatings({ ...fill(3), [QUESTION_IDS[0]]: 6 }), false);
  assert.equal(validateRatings({ ...fill(3), [QUESTION_IDS[0]]: 2.5 }), false);
});

test('Test A — all 20 ratings identical => 100%', () => {
  const a = fill((i) => (i % 5) + 1);
  const result = calculateMatch(a, { ...a });
  assert.equal(result.overall, 100);
  assert.deepEqual(result.categories.map((c) => c.score), [100, 100, 100]);
  assert.equal(result.exactMatchCount, 20);
  assert.equal(result.averageDifference, 0);
});

test('Test B — every rating A=1, B=5 => 0%', () => {
  const result = calculateMatch(fill(1), fill(5));
  assert.equal(result.overall, 0);
  assert.deepEqual(result.categories.map((c) => c.score), [0, 0, 0]);
  assert.equal(result.exactMatchCount, 0);
  assert.equal(result.averageDifference, 4);
});

test('Test C — every rating differs by exactly 2 => 50%', () => {
  const result = calculateMatch(fill(2), fill(4));
  assert.equal(result.overall, 50);
  assert.deepEqual(result.categories.map((c) => c.score), [50, 50, 50]);
  assert.equal(result.averageDifference, 2);
});

test('category scores are independent (food 100, movies 0, places 50)', () => {
  const a = fill(3);
  const b = fill(3);
  QUESTIONS.forEach((q) => {
    if (q.category === 'movies') {
      a[q.id] = 1;
      b[q.id] = 5; // difference 4 everywhere in movies
    }
    if (q.category === 'places') {
      a[q.id] = 1;
      b[q.id] = 3; // difference 2 everywhere in places
    }
  });
  const result = calculateMatch(a, b);
  assert.equal(result.categories.find((c) => c.category === 'food')?.score, 100);
  assert.equal(result.categories.find((c) => c.category === 'movies')?.score, 0);
  assert.equal(result.categories.find((c) => c.category === 'places')?.score, 50);
  assert.equal(result.overall, 50);
  assert.equal(compatibility(a, b), result.overall);
});

test('most-in-sync prioritises exact matches; biggest surprise finds largest gap', () => {
  const a = fill(3);
  const b = fill(3);
  const pizza = 'food-pizza';
  const horror = 'movies-horror';
  b[pizza] = 5;
  a[pizza] = 5;
  a[horror] = 1;
  b[horror] = 5;
  const result = calculateMatch(a, b);
  assert.equal(result.mostInSync[0].itemId, pizza);
  assert.equal(result.mostInSync[0].difference, 0);
  assert.equal(result.biggestSurprises[0].itemId, horror);
  assert.equal(result.biggestSurprises[0].difference, 4);
  assert.ok(result.insights.some((line) => line.includes('Horror Movies')));
});

console.log(`\n${passed} algorithm checks passed.\n`);

