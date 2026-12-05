import { listen, prepareSpeech, speechUnavailable } from './speech.mjs';

const app = document.querySelector('#app');
const storageKey = 'safeword.setup';
const demo = new URLSearchParams(location.search).get('demo') === '1';
const reasonText = {
  digits: 'You’re reading numbers out loud.',
  compliance: 'You’re agreeing quickly.',
  panic: 'You sound under pressure.'
};
let settings;
let screen;
let stopMic;
let attempt = 0;
let cooldown;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && ['question', 'answer', 'contact'].every(field => typeof saved[field] === 'string' && saved[field].trim())) settings = saved;
} catch {
  // Setup can still render when browser storage is unavailable.
}

function show(name, html, focus = true) {
  screen = name;
  document.documentElement.dataset.screen = name;
  app.innerHTML = `<header class="masthead"><img src="./wordmark.svg" class="brand" alt="SafeWord" width="126" height="24"></header><section class="content" aria-labelledby="title">${html}</section>`;
  if (focus) app.querySelector('#title').focus();
}

function action(label, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', handler);
  return button;
}

function setup() {
  show('setup', `
    <h1 id="title" tabindex="-1">Choose your codeword.</h1>
    <p class="intro">Pick a question only someone you trust can answer.</p>
    <form>
      <fieldset><legend>Private codeword</legend>
        <label for="question">Secret question</label>
        <input id="question" name="question" required minlength="8" maxlength="120" autocomplete="off">
        <label for="answer">Secret answer</label>
        <input id="answer" name="answer" type="password" required minlength="4" maxlength="120" autocomplete="off">
      </fieldset>
      <label for="contact">Trusted contact name</label>
      <input id="contact" name="contact" required maxlength="60" autocomplete="off">
      <p class="form-error" role="alert" hidden></p>
      <button type="submit">Save and continue</button>
    </form>`, false);
  const form = app.querySelector('form');
  form.addEventListener('input', event => event.target.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    for (const [field, minimum] of Object.entries({ question: 8, answer: 4, contact: 1 })) {
      if (values[field].length >= minimum) continue;
      form.elements[field].setCustomValidity(minimum === 1 ? 'Enter a name.' : `Use at least ${minimum} characters.`);
      form.elements[field].reportValidity();
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(values));
    } catch {
      const error = form.querySelector('[role="alert"]');
      error.hidden = false;
      error.textContent = 'Allow browser storage to save your setup, then try again.';
      return;
    }
    settings = values;
    idle();
  });
}

function idle(message = '', focus = true) {
  const useDemo = demo && Boolean(message);
  show('idle', `
    <h1 id="title" tabindex="-1">Pause before you share.</h1>
    <p class="intro">Use headphones and start listening before a call.</p>
    <div class="actions"></div>
    <p class="status" role="status"></p>`, focus);
  app.querySelector('.actions').append(useDemo ? action('Run sample alert', () => interrupt('digits')) : action('Start listening', start));
  if (useDemo) app.querySelector('.intro').textContent = 'Try the alert with a sample trigger.';
  app.querySelector('.status').textContent = message;
}

function disarm() {
  attempt++;
  stopMic?.();
  stopMic = undefined;
}

async function start() {
  const session = ++attempt;
  show('starting', `
    <h1 id="title" tabindex="-1">Getting ready.</h1>
    <p class="intro" role="status">Preparing private listening…</p>
    <div class="actions"></div>`);
  app.querySelector('.actions').append(action('Cancel', () => { disarm(); idle(); }));
  try {
    const Recognition = await prepareSpeech(message => {
      if (session === attempt) app.querySelector('[role="status"]').textContent = message;
    });
    if (session !== attempt) return;
    stopMic = listen(Recognition, {
      ready: () => {
        if (screen === 'listening') return;
        show('listening', `
          <div class="listen-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          <h1 id="title" tabindex="-1">Listening.</h1>
          <p class="intro">Your speech stays on this device.</p>
          <div class="actions"></div>`);
        app.querySelector('.actions').append(action('Stop listening', () => { disarm(); idle(); }));
      },
      trigger: interrupt,
      failed: message => { disarm(); idle(message); }
    });
  } catch (error) {
    if (session === attempt) idle(error instanceof DOMException ? speechUnavailable : error.message);
  }
}

function interrupt(reason) {
  disarm();
  show('interrupt', `
    <h1 id="title" tabindex="-1">Stop.</h1>
    <p class="intro">${reasonText[reason]} Pause before you share anything else.</p>
    <div class="actions"></div>`);
  app.querySelector('.actions').append(action('Ask the codeword', verify));
}

function verify() {
  show('verify', `
    <p class="context">Ask them your secret question</p>
    <h1 id="title" tabindex="-1" dir="auto"></h1>
    <div class="actions choices" role="group" aria-label="Did they know the answer?"></div>`);
  app.querySelector('#title').textContent = settings.question;
  app.querySelector('.actions').append(
    action('They didn’t', escapeCall),
    action('They answered correctly', idle.bind(null, ''))
  );
}

function escapeCall() {
  show('escape', `
    <h1 id="title" tabindex="-1">Need a moment?</h1>
    <p class="intro">End the call on your phone if you can.</p>
    <div class="actions"></div>`);
  app.querySelector('.actions').append(action('Show call drop', drop));
}

function drop() {
  show('drop', `
    <div class="signal-mark" aria-hidden="true"><i></i><i></i><i></i></div>
    <h1 id="title" tabindex="-1">Connection lost.</h1>
    <p class="intro">Poor network connection</p>
    <div class="actions"></div>
    <p class="toast" role="status"><bdi></bdi><small>Simulation</small></p>`);
  app.querySelector('.toast bdi').textContent = `SMS sent to ${settings.contact} ✓`;
  const done = action('Done', () => { clearTimeout(cooldown); idle(); });
  done.disabled = true;
  app.querySelector('.actions').append(done);
  cooldown = setTimeout(() => { done.disabled = false; }, 3000);
}

document.addEventListener('keydown', event => {
  if (!demo || event.repeat || event.code !== 'F8' || !['idle', 'starting', 'listening'].includes(screen)) return;
  event.preventDefault();
  interrupt('digits');
});
window.addEventListener('pagehide', () => {
  if (['starting', 'listening'].includes(screen)) {
    disarm();
    idle('', false);
  }
});

if (settings) idle('', false);
else setup();
