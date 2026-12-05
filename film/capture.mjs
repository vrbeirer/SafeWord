import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const endpoint = `http://127.0.0.1:${process.env.SAFEWORD_CDP ?? '9347'}`;
const origin = process.env.SAFEWORD_URL ?? 'http://127.0.0.1:8793';
const targets = await (await fetch(`${endpoint}/json`)).json();
const ws = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const pending = new Map();
const frames = [];
const writing = [];
let id = 0;
await mkdir('.qa/recording', { recursive: true });

function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

ws.onmessage = ({ data }) => {
  const packet = JSON.parse(data);
  if (packet.method === 'Page.screencastFrame') {
    const { data, metadata, sessionId } = packet.params;
    void command('Page.screencastFrameAck', { sessionId });
    const file = `frame-${String(frames.length).padStart(4, '0')}.jpg`;
    frames.push({ file, timestamp: metadata.timestamp });
    writing.push(writeFile(`.qa/recording/${file}`, Buffer.from(data, 'base64')));
  }
  const request = pending.get(packet.id);
  if (request) {
    pending.delete(packet.id);
    if (packet.error) request.reject(new Error(packet.error.message));
    else request.resolve(packet.result);
  }
};

async function run(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, userGesture: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

async function view(name) {
  const end = Date.now() + 10000;
  while (Date.now() < end) {
    if (await run(`document.documentElement.dataset.screen === ${JSON.stringify(name)}`)) return;
    await wait(66);
  }
  throw new Error(`Expected ${name}, saw ${await run('document.body.innerText')}`);
}

function click(name) {
  return run(`[...document.querySelectorAll('button')].find(button => button.textContent === ${JSON.stringify(name)}).click()`);
}

try {
  await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride', { width: 415, height: 760, deviceScaleFactor: 1.55, mobile: false });
  await command('Page.navigate', { url: `${origin}/demo/?sample=1` });
  await view('idle');
  await run(`document.fonts.ready.then(() => true)`);
  await command('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 700, maxHeight: 1300, everyNthFrame: 2 });
  await wait(760);
  await click('Play sample call');
  await view('interrupt');
  await wait(2800);
  await click('Check who’s calling');
  await view('verify');
  await wait(4050);
  await click('They didn’t know');
  await view('escape');
  await wait(2250);
  await click('Show call drop');
  await view('drop');
  await wait(3600);
  await command('Page.stopScreencast');
  await Promise.all(writing);
  await writeFile('.qa/recording/timing.json', JSON.stringify(frames));
  console.log(`Recorded ${frames.length} frames from the actual sample call.`);

  for (const [width, height, name] of [[1440, 960, 'hero-desktop'], [390, 844, 'hero-mobile']]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await command('Page.navigate', { url: origin });
    await wait(2600);
    const { data } = await command('Page.captureScreenshot', { format: 'png' });
    await writeFile(`.qa/${name}.png`, Buffer.from(data, 'base64'));
  }
} finally {
  ws.close();
}
