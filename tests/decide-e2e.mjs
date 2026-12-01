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
    } catch { /* browser starting */ }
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
    errors.push(`exception: ${message.params.exceptionDetails.text}`);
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
  if (response.result?.exceptionDetails) {
    throw new Error(`Eval failed: ${JSON.stringify(response.result.exceptionDetails)}`);
  }
  return response.result?.result?.value;
}

const text = () => evaluate('return document.body.innerText;');

const clickText = (label, selector = 'button') => evaluate(`
  const target = [...document.querySelectorAll(${JSON.stringify(selector)})].find((el) => el.innerText.includes(${JSON.stringify(label)}));
  if (!target) throw new Error('Button not found: ' + ${JSON.stringify(label)});
  target.click();
  return true;
`);

async function checkNoOverflow(label) {
  const sizes = await evaluate(`
    return { scroll: document.documentElement.scrollWidth, inner: window.innerWidth };
  `);
  assert.ok(sizes.scroll <= sizes.inner + 1, `${label} overflows horizontally: ${sizes.scroll} > ${sizes.inner}`);
}

async function setInputs(selector, values) {
  await evaluate(`
    const inputs = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    const vals = ${JSON.stringify(values)};
    vals.forEach((v, i) => {
      if (!inputs[i]) throw new Error('Missing input at index ' + i);
      setter.call(inputs[i], v);
      inputs[i].dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  `);
}

async function setupFoodParticipants(names) {
  await clickText('Food', '.decide-cat-card');
  await wait(120);
  while ((await evaluate(`return document.querySelectorAll('.decide-participants-grid .name-field__input input').length;`)) < names.length) {
    await clickText('Add Another Participant');
    await wait(60);
  }
  await setInputs('.decide-participants-grid .name-field__input input', names);
  await clickText('Start Selecting Options');
  await wait(150);
}

async function pickOptions(optionNames) {
  for (const name of optionNames) {
    await clickText(name, '.decide-option-card__btn');
    await wait(40);
  }
}

console.log('\nTasteSync Decide Together E2E verification\n');
await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url: APP_URL });
await wait(700);

// 1. Landing page preserves existing hero and exposes Decide Together + 8 categories
let body = await text();
assert.ok(body.includes('Two People.') && body.includes('20 Choices.'), 'Existing hero missing');
assert.ok(body.includes('Decide Together'), 'Decide Together CTA missing');
for (const cat of ['Food', 'Movies', 'Travel', 'Games', 'Shopping', 'Activities', 'Music', 'Custom Decision']) {
  assert.ok(body.includes(cat), `Category missing on landing: ${cat}`);
}
console.log('  PASS  Landing page preserves hero and shows all 8 decision categories');

// 2. Case A: Partial Matching (Alex: Pizza, Burger, Pasta; Sam: Burger, Pasta, Noodles)
await clickText('Decide Together');
await wait(150);
await setupFoodParticipants(['Alex', 'Sam']);
await pickOptions(['Pizza', 'Burger', 'Pasta']);
await clickText('Lock In & Pass to Sam');
await wait(120);
await clickText("I’m Ready, Choose My Options");
await wait(120);
await pickOptions(['Burger', 'Pasta', 'Noodles']);
await clickText('Compare Choices');
await wait(200);
body = await text();
assert.ok(body.includes('You agree on 2 choices!'), `Partial match heading missing: ${body}`);
assert.ok(body.includes('Burger') && body.includes('Pasta'), 'Common options missing');
await clickText('Pasta', '.decide-match-panel .decide-option-card__btn');
await wait(60);
await clickText('Confirm Final Choice');
await wait(200);
body = await text();
assert.ok(body.includes('Your TasteSync Decision!') && body.includes('Pasta'), 'Partial final decision missing');
const hasImg = await evaluate(`return Boolean(document.querySelector('.decide-result-card__img img')?.getAttribute('src')?.startsWith('data:image/svg+xml'));`);
assert.equal(hasImg, true, 'Result image missing');
console.log('  PASS  Case A (Partial Matching) matches Burger & Pasta and confirms final result');

// 3. Case B: No Match -> Animated Spinning Wheel + Sound Toggle + Spin Again + Final Result
await clickText('Start New Decision');
await wait(150);
await setupFoodParticipants(['Alex', 'Sam']);
await pickOptions(['Pizza', 'Sandwich']);
await clickText('Lock In & Pass to Sam');
await wait(100);
await clickText("I’m Ready, Choose My Options");
await wait(100);
await pickOptions(['Burger', 'Noodles']);
await clickText('Compare Choices');
await wait(300);

body = await text();
assert.ok(body.toLowerCase().includes('smart decision wheel · 4 eligible options'), `Decision wheel did not launch with 4 unique options: ${body.slice(0, 300)}`);
await clickText('Sound On');
await wait(50);
body = await text();
assert.ok(body.includes('Sound Off'), 'Sound toggle did not switch to Sound Off');

// Wait for 4.2s wheel animation to finish
await wait(4600);
body = await text();
assert.ok(body.toLowerCase().includes('wheel landed!'), `Wheel did not finish spinning: ${body.slice(0, 300)}`);
const wheelWinnerName = await evaluate(`return document.querySelector('.wheel-result-card--winner h3')?.innerText?.trim();`);
assert.ok(['Pizza', 'Burger', 'Noodles', 'Sandwich'].includes(wheelWinnerName), `Unexpected wheel winner: ${wheelWinnerName}`);
await clickText('View Final Decision');
await wait(150);
body = await text();
assert.ok(body.includes('Your TasteSync Decision!') && body.includes(wheelWinnerName), 'Wheel final result screen missing');
console.log(`  PASS  Case B (No Match) animated wheel landed cleanly on "${wheelWinnerName}"`);

// 4. Case C: Identical Selections (Pizza, Burger, Pasta)
await clickText('Start New Decision');
await wait(150);
await setupFoodParticipants(['Alex', 'Sam']);
await pickOptions(['Pizza', 'Burger', 'Pasta']);
await clickText('Lock In & Pass to Sam');
await wait(100);
await clickText("I’m Ready, Choose My Options");
await wait(100);
await pickOptions(['Pizza', 'Burger', 'Pasta']);
await clickText('Compare Choices');
await wait(200);
body = await text();
assert.ok(body.includes('Your TasteSync Decision!') && body.toLowerCase().includes('identical selections'), 'Case C identical result missing');
const identicalWinner = await evaluate(`return document.querySelector('.decide-result-card__copy h2')?.innerText?.trim();`);
assert.ok(['Pizza', 'Burger', 'Pasta'].includes(identicalWinner), `Unexpected identical winner: ${identicalWinner}`);
console.log(`  PASS  Case C (Identical Selections) randomly picked "${identicalWinner}"`);

// 5. Custom Decision category + Mobile 390px responsiveness check
await send('Emulation.setDeviceMetricsOverride', {
  width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
});
await clickText('Start New Decision');
await wait(150);
await checkNoOverflow('Decide Category (390px)');
await clickText('Custom Decision', '.decide-cat-card');
await wait(120);
await clickText('Add Another Participant');
await wait(60);
await setInputs('.decide-participants-grid .name-field__input input', ['Alex', 'Sam', 'Jordan']);
await checkNoOverflow('Decide Participants (390px)');
await clickText('Start Selecting Options');
await wait(150);
await setInputs('.custom-option-bar__fields input', ['Thai Curry', 'Spicy coconut noodles']);
await clickText('Add Option');
await wait(80);
await setInputs('.custom-option-bar__fields input', ['Ramen Bar', 'Rich tonkotsu broth']);
await clickText('Add Option');
await wait(80);
await checkNoOverflow('Decide Select Options (390px)');
console.log('  PASS  Custom Decision (3 participants) & 390px mobile layout have zero overflow');

assert.deepEqual(errors, [], `Console errors:\n${errors.join('\n')}`);
console.log('  PASS  No JavaScript console errors or uncaught exceptions\n');

ws.close();
process.exit(0);
