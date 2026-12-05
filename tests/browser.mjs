import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = process.env.SAFEWORD_URL ?? 'http://127.0.0.1:8766';
const port = process.env.SAFEWORD_CDP ?? '9331';
const output = process.env.SAFEWORD_CAPTURES;
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0;
const pending = new Map();
const errors = [];
const external = [];
ws.onmessage = ({ data }) => {
  const reply = JSON.parse(data);
  const job = pending.get(reply.id);
  if (job) {
    pending.delete(reply.id);
    if (reply.error) job.reject(new Error(reply.error.message));
    else job.resolve(reply.result);
  }
  if (reply.method === 'Runtime.exceptionThrown') errors.push(reply.params.exceptionDetails.text);
  if (reply.method === 'Log.entryAdded' && reply.params.entry.level === 'error') errors.push(reply.params.entry.text);
  if (reply.method === 'Network.requestWillBeSent' && !reply.params.request.url.startsWith(`${origin}/`)) external.push(reply.params.request.url);
};

function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

async function until(expression, limit = 5000) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    const value = await evaluate(expression);
    if (value) return value;
    await wait(80);
  }
  throw new Error(`Timed out waiting for ${expression}. Screen: ${await evaluate('document.body.innerText')}`);
}

async function screen(name, capture = name, timeout) {
  await until(`document.documentElement.dataset.screen === ${JSON.stringify(name)}`, timeout);
  assert(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), `${name} overflows`);
  if (output && capture) {
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    await writeFile(`${output}/${capture}.png`, Buffer.from(data, 'base64'));
  }
}

function click(label) {
  return evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent === ${JSON.stringify(label)}).click()`);
}

async function key(code) {
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: code, code });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: code, code });
}

const contacts = [
  { name: 'Mira', role: 'Sister', question: 'What did we call our old radio?', answer: 'Juniper' },
  { name: 'Ravi', role: 'Friend', question: 'Which park did we meet at?', answer: 'Lodhi Garden' }
];

function choose(name) {
  return evaluate(`(()=>{const select=document.querySelector('select'); select.value=[...select.options].find(o=>o.textContent.startsWith(${JSON.stringify(name)})).value; select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
}

async function addPerson(person, label) {
  await click(label);
  await screen('edit', '');
  await evaluate(`Object.entries(${JSON.stringify(person)}).forEach(([key, value]) => document.querySelector('input[name="' + key + '"]').value = value)`);
  await click('Save person');
  await screen('people', '');
  assert.match(await evaluate('document.body.innerText'), new RegExp(person.role));
}

function speak(transcript) {
  return evaluate(`testMic.onresult({ resultIndex: 0, results: [{ 0: { transcript: ${JSON.stringify(transcript)} }, isFinal: false }] })`);
}

try {
  if (output) await mkdir(output, { recursive: true });
  await cdp('Runtime.enable');
  await cdp('Log.enable');
  await cdp('Network.enable');
  await cdp('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage' });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 410, height: 750, deviceScaleFactor: 2, mobile: false });
  await cdp('Page.navigate', { url: `${origin}/demo/?sample=1` });
  await screen('people', '');
  await addPerson(contacts[0], 'Add a person');
  await addPerson(contacts[1], '+ Add another person');
  await screen('people', 'people');
  await click('Continue');
  await screen('idle');
  await cdp('Page.reload');
  await until('document.querySelectorAll("select option").length === 3');
  await choose('Ravi');
  await evaluate(`void Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: class TestSpeech {
    static async available() { return 'available'; }
    static async install() { return true; }
    get processLocally() { return this.local; }
    set processLocally(value) { this.local = value; }
    start() { if (!this.local) throw new Error('Local mode is required'); window.testMic = this; this.onstart(); }
    abort() { if (window.testMic === this) window.testMic = null; }
  }});`);
  await click('Start listening');
  await screen('listening', '');
  await speak('P R A N A V');
  await speak('my phone number is 9876543210');
  assert.equal(await evaluate('document.querySelector(".warning").textContent'), '');
  await speak('four nine two seven');
  await until('document.querySelector(".warning")?.textContent.startsWith("Think")');
  await wait(3100);
  await speak('four nine two seven six');
  await until('document.querySelector(".warning")?.textContent.startsWith("Still")');
  await speak('my OTP is four nine two seven six one');
  await screen('interrupt', '');
  const anchor = await evaluate(`document.querySelector('.primary').getBoundingClientRect().bottom`);
  assert.equal(await evaluate('testMic'), null);
  await click('Check who’s calling');
  await screen('verify', '');
  assert.equal(await evaluate('document.querySelector("blockquote").textContent'), contacts[1].question);
  await choose('Mira');
  assert.equal(await evaluate('document.querySelector("blockquote").textContent'), contacts[0].question);
  assert(!(await evaluate('document.body.innerText')).includes(contacts[0].answer));
  assert.equal(await evaluate(`document.querySelector('.primary').getBoundingClientRect().bottom`), anchor);
  await click('They didn’t know');
  await screen('escape', '');
  assert.equal(await evaluate(`document.querySelector('.primary').getBoundingClientRect().bottom`), anchor);
  await click('Show call drop');
  await screen('drop', '');
  assert.match(await evaluate('document.body.innerText'), /SMS sent to Mira ✓\s+Simulation/u);
  await until('!document.querySelector(".primary").disabled');
  await click('Done');
  await screen('idle', '');

  await click('Play sample call');
  await screen('listening', 'sample-listening');
  await until('document.querySelector(".warning")?.textContent.startsWith("Think")');
  await screen('listening', 'sample-warning');
  await until('document.querySelector(".warning")?.textContent.startsWith("Still")');
  await screen('listening', 'sample-reminder');
  await screen('interrupt', 'sample-stop');
  await click('Check who’s calling');
  await screen('verify', 'sample-verify');
  await click('They didn’t know');
  await screen('escape', 'sample-escape');
  await click('Show call drop');
  await screen('drop', 'sample-drop');
  await until('!document.querySelector(".primary").disabled');
  await click('Done');
  await screen('idle', '');
  await evaluate(`SpeechRecognition.available = async () => 'unavailable'`);
  await click('Start listening');
  await until(`document.querySelector('[role="status"]')?.textContent.includes('desktop Google Chrome')`);
  await key('F8');
  await screen('interrupt', '');

  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('Verified two contacts, both selection points, two digit warnings, a private-data takeover, the sample call, and a stable action position.');
} finally {
  ws.close();
}
