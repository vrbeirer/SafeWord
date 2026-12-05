import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const base = `http://127.0.0.1:${process.env.SAFEWORD_CDP ?? '9347'}`;
const targets = await (await fetch(`${base}/json`)).json();
const ws = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const pending = new Map();
const frames = [];
const writing = [];
let id = 0;
await mkdir('.qa/render', { recursive: true });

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
    frames.push({ file, time: metadata.timestamp });
    writing.push(writeFile(`.qa/render/${file}`, Buffer.from(data, 'base64')));
  }
  const request = pending.get(packet.id);
  if (request) {
    pending.delete(packet.id);
    if (packet.error) request.reject(new Error(packet.error.message));
    else request.resolve(packet.result);
  }
};

async function run(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

try {
  await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await command('Page.navigate', { url: 'http://127.0.0.1:8794/' });
  await wait(1400);
  await run(`document.fonts.ready.then(() => !!window.__timelines.safeword)`);
  await command('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: 1920, maxHeight: 1080 });
  await wait(260);
  const start = await run(`(() => {
    const tl = window.__timelines.safeword;
    const video = document.querySelector('#device');
    tl.call(() => { void video.play(); }, [], 4);
    tl.play(0);
    return (performance.timeOrigin + performance.now()) / 1000;
  })()`);
  await wait(30400);
  await command('Page.stopScreencast');
  await Promise.all(writing);
  const during = frames.filter(frame => frame.time >= start && frame.time < start + 30);
  if (!during.length) throw new Error('The browser did not record frames.');
  const manifest = during.flatMap((frame, index) => {
    const end = during[index + 1]?.time ?? start + 30;
    const begin = index === 0 ? start : frame.time;
    return [`file '${frame.file}'`, `duration ${Math.max(.001, end - begin).toFixed(6)}`];
  });
  manifest.push(`file '${during.at(-1).file}'`);
  await writeFile('.qa/render/edit.txt', manifest.join('\n') + '\n');
  console.log(`Captured ${during.length} composition frames.`);
} finally {
  ws.close();
}
