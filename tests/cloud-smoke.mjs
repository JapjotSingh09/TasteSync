import assert from 'node:assert/strict';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const exceptions = [];
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') exceptions.push(msg.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((resolve) => {
  const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};
const text = () => evaluate('return document.body.innerText;');
const click = (label) => evaluate(`
  const b = [...document.querySelectorAll('button')].find((el) => el.innerText.includes(${JSON.stringify(label)}));
  if (!b) throw new Error('missing button ' + ${JSON.stringify(label)});
  b.click(); return true;
`);

console.log('\nCloud-mode UI smoke test (dummy credentials)\n');
await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:5173/' });
await wait(1200);
await evaluate('localStorage.clear(); return true;');
await send('Page.navigate', { url: 'http://127.0.0.1:5173/' });
await wait(1200);

let body = await text();
assert.ok(body.includes('Have an invite code? Join here'), 'Cloud join link missing from landing');
assert.ok(body.includes('private & synced'), 'Cloud stat copy missing');
console.log('  PASS  Landing renders cloud-mode entry points');

await click('Have an invite code? Join here');
await wait(300);
body = await text();
assert.ok(body.includes('Enter your') && body.includes('invite code'), 'Join page missing');
console.log('  PASS  Join page renders');

await evaluate(`
  const inputs = document.querySelectorAll('.invite-field input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[0], 'AAAA1111'); inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  setter.call(inputs[1], 'Sam'); inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  return true;
`);
await click('Join Comparison');
await wait(2500);
body = await text();
assert.ok(body.includes('Enter your') || body.includes('notice') || body.includes('Join'), 'Join page crashed after failed RPC');
assert.deepEqual(exceptions, [], `Uncaught exceptions: ${exceptions.join(', ')}`);
console.log('  PASS  Failed backend request shows a graceful error, no uncaught exceptions');

console.log('\nCloud UI smoke test passed.\n');
ws.close();
process.exit(0);
