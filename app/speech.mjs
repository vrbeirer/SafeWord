import { createDetector } from './detect.mjs';

export const speechUnavailable = 'Private listening is unavailable here. Open SafeWord directly in an up-to-date desktop Google Chrome tab.';

export async function prepareSpeech(report) {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!Recognition?.available || !Recognition.install || !('processLocally' in Recognition.prototype)) {
    throw new Error(speechUnavailable);
  }
  const options = { langs: ['en-US'], processLocally: true };
  const availability = await Recognition.available(options);
  if (availability === 'unavailable') throw new Error(speechUnavailable);
  if (availability !== 'available') {
    report('Downloading the private speech pack…');
    let deadline;
    try {
      const timeLimit = new Promise(resolve => { deadline = setTimeout(resolve, 90000, false); });
      const installed = await Promise.race([Recognition.install(options), timeLimit]);
      if (!installed) throw new Error('The private speech pack isn’t ready. Check your connection and try again.');
    } finally {
      clearTimeout(deadline);
    }
  }
  return Recognition;
}

export function listen(Recognition, { ready, signal, failed }) {
  const recognition = new Recognition();
  const detect = createDetector();
  let active = true;
  let restart;
  let startedAt;
  recognition.processLocally = true;
  if (recognition.processLocally !== true) throw new Error(speechUnavailable);
  recognition.lang = 'en-US';
  recognition.continuous = true;
  recognition.interimResults = true;

  function stop() {
    if (!active) return;
    active = false;
    clearTimeout(restart);
    recognition.abort();
  }

  function start() {
    if (!active) return;
    startedAt = performance.now();
    try {
      recognition.start();
    } catch {
      stop();
      failed('The microphone could not start. Try again.');
    }
  }

  recognition.onstart = () => { if (active) ready(); };
  recognition.onresult = event => {
    if (!active) return;
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (!result.isFinal) {
        interim += ` ${result[0].transcript}`;
        continue;
      }
      const reason = detect(result[0].transcript, true);
      if (reason) signal(reason);
      if (!active) return;
    }
    const reason = interim && detect(interim, false);
    if (reason) signal(reason);
  };
  recognition.onerror = ({ error }) => {
    if (!active || error === 'no-speech' || error === 'aborted') return;
    stop();
    const message = {
      'not-allowed': 'Allow microphone access in your browser and try again.',
      'audio-capture': 'Connect a microphone and try again.',
      'language-not-supported': 'The private speech pack is unavailable.'
    }[error] ?? 'Private listening stopped. Try again.';
    failed(message);
  };
  recognition.onend = () => {
    if (active) restart = setTimeout(start, Math.max(100, 650 - (performance.now() - startedAt)));
  };
  restart = setTimeout(start, 0);
  return stop;
}
