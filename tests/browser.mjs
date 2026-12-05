import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = process.env.SAFEWORD_URL ?? 'http://127.0.0.1:8766';
const port = process.env.SAFEWORD_CDP ?? '9331';
const live = process.argv.includes('--live');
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

const question = 'What did we name the mango tree?';
try {
  if (output) await mkdir(output, { recursive: true });
  await cdp('Runtime.enable');
  await cdp('Log.enable');
  await cdp('Network.enable');
  await cdp('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage' });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 420, height: 760, deviceScaleFactor: 2, mobile: false });
  await cdp('Page.navigate', { url: `${origin}/?demo=1` });
  await screen('setup');
  await evaluate(`document.querySelector('#question').value = ${JSON.stringify(question)};
    document.querySelector('#answer').value = 'Sunday';
    document.querySelector('#contact').value = 'Mom';`);
  await click('Save and continue');
  await screen('idle');
  await cdp('Page.reload');
  await screen('idle', 'idle-restored');
  if (!live) await evaluate(`
    void Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: class TestSpeech {
      static async available() { return 'available'; }
      static async install() { return true; }
      get processLocally() { return this.local; }
      set processLocally(value) { this.local = value; }
      start() {
        if (!this.local) throw new Error('Local mode is required');
        window.testMic = this;
        this.onstart();
      }
      abort() { if (window.testMic === this) window.testMic = null; }
    }});
  `);

  for (let turn = 0; turn < (live ? 10 : 12); turn++) {
    await click('Start listening');
    await screen('listening', turn === 0 ? 'listening' : '', live ? 95000 : 5000);
    const start = performance.now();
    if (!live) {
      const transcript = ['four nine two seven six one', 'yes haan okay', "I'm scared"][turn % 3];
      await evaluate(`testMic.onresult({ resultIndex: 0, results: [{ 0: { transcript: ${JSON.stringify(transcript)} }, isFinal: false }] })`);
    }
    await screen('interrupt', turn === 0 ? 'interrupt' : '', live ? 12000 : 5000);
    console.log(`Trigger ${turn + 1} after ${Math.round(performance.now() - start)} ms (${live ? 'since listening check' : 'from injected browser speech result'})`);
    const reasons = ['You’re reading numbers out loud.', 'You’re agreeing quickly.', 'You sound under pressure.'];
    const shown = await evaluate('document.querySelector(".intro").textContent');
    assert(shown.startsWith(reasons[live ? 0 : turn % 3]));
    if (!live) assert.equal(await evaluate('testMic'), null);
    await click('Ask the codeword');
    await screen('verify', turn === 0 ? 'verify' : '');
    assert.equal(await evaluate("document.querySelector('h1').textContent"), question);
    assert(!(await evaluate('document.body.innerText')).includes('Sunday'));
    if (turn === 0) {
      await click('They didn’t');
      await screen('escape');
      await click('Show call drop');
      await screen('drop');
      assert.match(await evaluate('document.body.innerText'), /SMS sent to Mom ✓\s+Simulation/u);
      assert.equal(await evaluate('document.querySelector("button").disabled'), true);
      await until('!document.querySelector("button").disabled');
      await click('Done');
    } else {
      await click('They answered correctly');
    }
    await screen('idle', '');
  }

  await key('F8');
  await screen('interrupt', '');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await click('Ask the codeword');
  await screen('verify', 'verify-desktop');
  await click('They answered correctly');
  await screen('idle', 'idle-desktop');
  if (!live) {
    await evaluate(`SpeechRecognition.available = async () => 'unavailable';`);
    await click('Start listening');
    await until(`document.querySelector('[role="status"]')?.textContent.includes('desktop Google Chrome')`);
    assert.equal(await evaluate('testMic'), null);
    await click('Run sample alert');
    await screen('interrupt', '');
  }
  assert.deepEqual(JSON.parse(await evaluate(`localStorage.getItem('safeword.setup')`)), { question, answer: 'Sunday', contact: 'Mom' });
  assert.equal(await evaluate('localStorage.length'), 1);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('Browser flow passed with no unexpected requests or console errors.');
} finally {
  ws.close();
}
