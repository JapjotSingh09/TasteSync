import assert from 'node:assert/strict';

const CDP_HOST = 'http://127.0.0.1:9222';
const APP_URL = 'http://127.0.0.1:5173/';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect() {
  let targets = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      targets = await (await fetch(`${CDP_HOST}/json`)).json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch { /* browser still starting */ }
    await wait(200);
  }
  const page = targets.find((t) => t.type === 'page');
  assert.ok(page, 'No Chrome page target found');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  return ws;
}

const ws = await connect();
let messageId = 0;
const pending = new Map();
const errors = [];

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    errors.push(`exception: ${message.params.exceptionDetails.text} ${message.params.exceptionDetails.exception?.description ?? ''}`);
  }
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    const entry = message.params.entry;
    if (entry.category === 'javascript' || entry.source === 'renderer') {
      errors.push(`console: ${entry.text}`);
    }
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(`console.error: ${message.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++messageId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', {
    expression: `(async () => { ${expression} })()`,
    returnByValue: true,
    awaitPromise: true,
  });
  const result = response.result?.result;
  if (response.result?.exceptionDetails) {
    throw new Error(`Eval failed: ${JSON.stringify(response.result.exceptionDetails)}`);
  }
  return result?.value;
}

const text = () => evaluate('return document.body.innerText;');

async function checkNoOverflow(label) {
  if (process.env.MOBILE !== '1') return;
  const sizes = await evaluate(`
    return { scroll: document.documentElement.scrollWidth, inner: window.innerWidth };
  `);
  assert.ok(sizes.scroll <= sizes.inner + 1, `${label} overflows horizontally: ${sizes.scroll} > ${sizes.inner}`);
  console.log(`  PASS  ${label} has no horizontal overflow at 390px`);
}
const clickText = (label, selector = 'button') => evaluate(`
  const target = [...document.querySelectorAll(${JSON.stringify(selector)})].find((el) => el.innerText.includes(${JSON.stringify(label)}));
  if (!target) throw new Error('Button not found: ' + ${JSON.stringify(label)});
  target.click();
  return true;
`);

async function rateCurrent(value) {
  await evaluate(`
    const tick = [...document.querySelectorAll('.rating-slider__tick')].find((el) => el.innerText.trim() === String(${value}));
    if (!tick) throw new Error('Rating tick not found');
    tick.click();
    return true;
  `);
  await wait(60);
}

async function nextQuestion() {
  await evaluate(`
    const buttons = [...document.querySelectorAll('.rating-card__actions button')];
    const target = buttons.find((el) => el.innerText.includes('Next') || el.innerText.includes('Finish Ratings'));
    if (!target) throw new Error('Next button not found');
    if (target.disabled) throw new Error('Next button disabled (rating not registered)');
    target.click();
    return true;
  `);
  await wait(70);
}

const expectedRating = (index) => (index % 5) + 1;
const expectedRatingB = (index) => ((index + 1) % 5) + 1;

async function rateAll(person) {
  for (let step = 0; step < 25; step++) {
    const body = await text();
    if (body.includes("Your turn,")) return;
    if (body.includes('Comparison & Analysis')) return;
    if (body.includes('Calculating your compatibility')) {
      await wait(400);
      continue;
    }
    const match = body.match(/Question (\d+) of 20/);
    assert.ok(match, `Expected rating question; got: ${body.slice(0, 220)}`);
    const index = Number(match[1]) - 1;
    const value = person === 'A' ? expectedRating(index) : expectedRatingB(index);
    await rateCurrent(value);
    await nextQuestion();
  }
  throw new Error('Rating loop exceeded 25 steps');
}

console.log('\nTasteSync end-to-end browser verification\n');
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
if (process.env.MOBILE === '1') {
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
  });
}
await send('Page.navigate', { url: APP_URL });
await wait(800);
await evaluate('localStorage.clear(); return true;');
await send('Page.navigate', { url: APP_URL });
await wait(1000);

let body = await text();
assert.ok(body.includes('Two People.') && body.includes('20 Choices.') && body.includes('One Connection.'), 'Landing hero missing');
assert.ok(body.includes('Discover Your Match'), 'Landing features missing');
await checkNoOverflow('Landing page');
console.log('  PASS  Landing page renders with hero, features and steps');

await clickText('Start Your Comparison');
await wait(250);
body = await text();
assert.ok(body.includes("Who's taking the taste test?"), 'Setup screen missing');
await checkNoOverflow('Setup page');

// Validation: empty names
await clickText("Let's Compare");
await wait(120);
body = await text();
assert.ok(body.includes('Please enter both names'), 'Empty-name validation missing');
console.log('  PASS  Setup validation rejects empty names');

// Validation: identical names
await evaluate(`
  const inputs = document.querySelectorAll('.name-field__input input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[0], 'Alex'); inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  setter.call(inputs[1], 'alex'); inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  return true;
`);
await clickText("Let's Compare");
await wait(120);
body = await text();
assert.ok(body.includes('different names'), 'Identical-name validation missing');
console.log('  PASS  Setup validation rejects identical names');

await evaluate(`
  const inputs = document.querySelectorAll('.name-field__input input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[1], 'Sam'); inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  return true;
`);
await clickText("Let's Compare");
await wait(250);
body = await text();
assert.ok(body.includes('Question 1 of 20'), 'Person A rating did not start');
await checkNoOverflow('Rating page');
console.log('  PASS  Person A session starts with question 1 of 20');

// Next disabled until a rating is chosen
const disabledAtStart = await evaluate(`
  return [...document.querySelectorAll('.rating-card__actions button')].find((b) => b.innerText.includes('Next')).disabled;
`);
assert.equal(disabledAtStart, true, 'Next should be disabled before rating');
console.log('  PASS  Unanswered questions cannot be skipped');

// Previous / Next navigation
await rateCurrent(expectedRating(0));
await nextQuestion();
await clickText('Previous');
await wait(80);
body = await text();
assert.ok(body.includes('Question 1 of 20'), 'Previous navigation failed');
await nextQuestion();
console.log('  PASS  Previous / Next navigation works');

// First 5 ratings, then refresh to verify persistence
for (let i = 1; i < 5; i++) {
  await rateCurrent(expectedRating(i));
  await nextQuestion();
}
await send('Page.navigate', { url: APP_URL });
await wait(900);
body = await text();
assert.ok(body.includes('Question 6 of 20'), `Session not restored: ${body.slice(0, 200)}`);
const restored = await evaluate(`
  return JSON.parse(localStorage.getItem('tastesync.session.v1')).ratingsA;
`);
assert.equal(Object.keys(restored).length, 5, 'Person A ratings not persisted');
console.log('  PASS  LocalStorage restores session and Person A ratings after refresh');

// Finish Person A
await rateAll('A');
await wait(200);
body = await text();
assert.ok(body.includes('Your turn, Sam!'), 'Transition screen missing');
assert.ok(!body.includes('Strongly Dislike'), 'Person A ratings leaked into Person B screen');
console.log('  PASS  Person A completes; transition hides Person A answers');

await clickText("I'm Ready");
await wait(200);
body = await text();
assert.ok(body.includes('Question 1 of 20'), 'Person B rating did not start');
await rateAll('B');
await wait(1500);
body = await text();
assert.ok(body.includes('Comparison & Analysis'), 'Dashboard missing after completion');
await checkNoOverflow('Dashboard');

const metrics = await evaluate(`
  return [...document.querySelectorAll('.metric-card__value')].map((el) => el.innerText.replace(/\\s/g, ''));
`);
assert.deepEqual(metrics, ['60%', '64%', '64%', '50%'], `Unexpected metrics: ${metrics}`);
console.log('  PASS  Dashboard shows correct calculated metrics (60 / 64 / 64 / 50)');

const chartCount = await evaluate('return document.querySelectorAll(".recharts-surface").length;');
assert.ok(chartCount >= 2, `Expected 2 charts, got ${chartCount}`);
console.log('  PASS  Recharts bar + radar charts render with real data');

// Category chart toggle (all 20 items)
await clickText('All 20 items');
await wait(250);
const bars = await evaluate('return document.querySelectorAll(".recharts-bar-rectangle").length;');
assert.ok(bars >= 20, `Expected 40 item bars, got ${bars}`);
console.log('  PASS  Detailed 20-item comparison chart works');

// Report navigation
await clickText('Taste Report', '.sidebar__link');
await wait(350);
body = await text();
assert.ok(body.includes('All 20 item comparisons'), 'Report section missing');
await checkNoOverflow('Report page');
const rows = await evaluate('return document.querySelectorAll(".report-table tbody tr").length;');
assert.equal(rows, 20, `Expected 20 report rows, got ${rows}`);
console.log('  PASS  Detailed report lists all 20 item comparisons');

// Settings and reset
await clickText('Settings', '.sidebar__link');
await wait(250);
body = await text();
assert.ok(body.includes('Session data') && body.includes('40 / 40'), 'Settings page missing');
await checkNoOverflow('Settings page');
await evaluate('window.confirm = () => true; return true;');
await clickText('Reset Comparison', '.settings-card--danger button');
await wait(300);
body = await text();
assert.ok(body.includes('Two People.') && body.includes('20 Choices.'), 'Reset did not return to landing');
const cleared = await evaluate("return localStorage.getItem('tastesync.session.v1') === null || JSON.parse(localStorage.getItem('tastesync.session.v1')).results === null;");
assert.ok(cleared, 'Reset did not clear results');
console.log('  PASS  Settings and reset confirmation work');

assert.deepEqual(errors, [], `Browser console errors:\n${errors.join('\n')}`);
console.log('  PASS  No JavaScript console errors or uncaught exceptions');

console.log('\nAll end-to-end checks passed.\n');
ws.close();
process.exit(0);
