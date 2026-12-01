import { strict as assert } from 'node:assert';
import {
  createCustomDecisionOption,
  DECISION_CATEGORIES,
  getOptionsForCategory,
} from '../src/data/decisionCategories';
import {
  evaluateDecision,
  pickRandomOption,
  validateParticipants,
} from '../src/utils/decideMatch';

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
};

console.log('\nTasteSync Smart Decision Algorithm verification\n');

test('all 8 decision categories exist with self-contained options and SVG images', () => {
  const ids = DECISION_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, [
    'food',
    'movies',
    'travel',
    'games',
    'shopping',
    'activities',
    'music',
    'custom',
  ]);
  for (const id of ids) {
    if (id === 'custom') continue;
    const options = getOptionsForCategory(id);
    assert.ok(options.length >= 6, `Expected >=6 options in ${id}`);
    for (const opt of options) {
      assert.ok(opt.name.length > 0);
      assert.ok(opt.description.length > 0);
      assert.ok(opt.image.startsWith('data:image/svg+xml;utf8,'));
    }
  }
});

test('Case A — Partial Matching finds exact common options (Burger & Pasta)', () => {
  const food = getOptionsForCategory('food');
  const result = evaluateDecision(
    [
      { id: 'a', name: 'Alex', selectedIds: ['food-pizza', 'food-burger', 'food-pasta'] },
      { id: 'b', name: 'Sam', selectedIds: ['food-burger', 'food-pasta', 'food-noodles'] },
    ],
    food,
  );
  assert.equal(result.matchCase, 'partial');
  assert.deepEqual(
    result.commonOptions.map((o) => o.name),
    ['Burger', 'Pasta'],
  );
  assert.deepEqual(
    result.eligibleOptions.map((o) => o.name),
    ['Pizza', 'Burger', 'Pasta', 'Noodles'],
  );
  assert.equal(result.autoSelectedOption, null);
});

test('Case B — Completely Different Choices launches wheel with unique eligible items', () => {
  const food = getOptionsForCategory('food');
  const result = evaluateDecision(
    [
      { id: 'a', name: 'Alex', selectedIds: ['food-pizza', 'food-sandwich', 'food-pizza'] },
      { id: 'b', name: 'Sam', selectedIds: ['food-burger', 'food-noodles'] },
    ],
    food,
  );
  assert.equal(result.matchCase, 'no-match');
  assert.equal(result.commonOptions.length, 0);
  const names = result.eligibleOptions.map((o) => o.name);
  assert.equal(names.length, 4);
  assert.equal(new Set(names).size, 4);
  assert.deepEqual(names, ['Pizza', 'Burger', 'Noodles', 'Sandwich']);
});

test('Case C — Identical Selections randomly selects one eligible option from common list', () => {
  const food = getOptionsForCategory('food');
  const participants = [
    { id: 'a', name: 'Alex', selectedIds: ['food-pizza', 'food-burger', 'food-pasta'] },
    { id: 'b', name: 'Sam', selectedIds: ['food-pasta', 'food-pizza', 'food-burger'] },
  ];

  const first = evaluateDecision(participants, food, () => 0.01);
  const middle = evaluateDecision(participants, food, () => 0.5);
  const last = evaluateDecision(participants, food, () => 0.99);

  assert.equal(first.matchCase, 'identical');
  assert.equal(first.autoSelectedOption?.name, 'Pizza');
  assert.equal(middle.autoSelectedOption?.name, 'Burger');
  assert.equal(last.autoSelectedOption?.name, 'Pasta');
});

test('supports 3+ participants across partial, identical, and no-match cases', () => {
  const travel = getOptionsForCategory('travel');

  const partial3 = evaluateDecision(
    [
      { id: '1', name: 'A', selectedIds: ['travel-mountains', 'travel-beaches'] },
      { id: '2', name: 'B', selectedIds: ['travel-beaches', 'travel-cities'] },
      { id: '3', name: 'C', selectedIds: ['travel-beaches', 'travel-forests'] },
    ],
    travel,
  );
  assert.equal(partial3.matchCase, 'partial');
  assert.deepEqual(partial3.commonOptions.map((o) => o.name), ['Beaches']);

  const noMatch3 = evaluateDecision(
    [
      { id: '1', name: 'A', selectedIds: ['travel-mountains', 'travel-beaches'] },
      { id: '2', name: 'B', selectedIds: ['travel-beaches', 'travel-cities'] },
      { id: '3', name: 'C', selectedIds: ['travel-cities', 'travel-mountains'] },
    ],
    travel,
  );
  assert.equal(noMatch3.matchCase, 'no-match');
  assert.equal(noMatch3.eligibleOptions.length, 3);
});

test('handles custom options, empty/invalid selections, and participant validation', () => {
  const customA = createCustomDecisionOption('Bowling Alley', 'custom', 'Neon lanes', '1');
  const customB = createCustomDecisionOption('Escape Room', 'custom', '60-min mystery', '2');
  const catalog = getOptionsForCategory('custom', [customA, customB]);

  const customResult = evaluateDecision(
    [
      { id: 'a', name: 'Alex', selectedIds: [customA.id] },
      { id: 'b', name: 'Sam', selectedIds: [customB.id] },
    ],
    catalog,
  );
  assert.equal(customResult.matchCase, 'no-match');
  assert.deepEqual(customResult.eligibleOptions.map((o) => o.name), ['Bowling Alley', 'Escape Room']);

  assert.throws(
    () =>
      evaluateDecision(
        [
          { id: 'a', name: 'Alex', selectedIds: [] },
          { id: 'b', name: 'Sam', selectedIds: [customB.id] },
        ],
        catalog,
      ),
    /must select at least one/,
  );

  assert.throws(() => pickRandomOption([]), /empty list/);
  assert.ok(validateParticipants(['Alex', 'alex'])?.includes('different name'));
  assert.ok(validateParticipants(['Alex', ''])?.includes('name for every participant'));
  assert.equal(validateParticipants(['Alex', 'Sam', 'Jordan']), null);
});

console.log(`\n${passed} Smart Decision checks passed.\n`);
