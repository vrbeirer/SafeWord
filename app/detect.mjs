const digit = String.raw`(?:[0-9०-९]+|zero|oh|one|two|three|four|five|six|seven|eight|nine|ek|do|teen|char|chaar|paanch|chhe|saat|aath|nau)`;
const digitRun = new RegExp(String.raw`(?<![\p{L}\p{N}])${digit}(?:[\s,.-]+${digit})*(?![\p{L}\p{N}])`, 'giu');
const compliance = /^(?:yes|yeah|yep|haan|han|ha|ji|okay|ok|हाँ|हां|जी|ठीक)$/iu;
const panic = /\b(?:i(?:['’]m| am) (?:so |really )?scared|what (?:do|should) i do|please help(?: me)?)\b|मुझे डर लग रहा है|मैं क्या करूँ|मेरी मदद करो/iu;
const windowMs = 4500;

export function createDetector() {
  let lastResult;

  return (transcript, final, now = performance.now()) => {
    if (lastResult && now - lastResult.time > windowMs) lastResult = undefined;
    const trailing = lastResult?.tail ?? '';
    const combined = `${trailing} ${transcript}`.trim();
    let tail = '';
    for (const match of combined.matchAll(digitRun)) {
      const count = match[0].split(/[\s,.-]+/u).reduce((sum, word) => sum + (/^[0-9०-९]+$/u.test(word) ? word.length : 1), 0);
      if (count >= 4) return 'digits';
      if (/^[\s,.-]*$/u.test(combined.slice(match.index + match[0].length))) tail = match[0];
    }
    const phrase = `${lastResult?.phrase ?? ''} ${transcript}`.trim().replace(/\s+/gu, ' ');
    if (panic.test(phrase)) return 'panic';

    let streak = lastResult?.streak ?? [];
    streak = streak.filter(time => now - time <= windowMs);
    for (const word of transcript.match(/[\p{L}\p{M}]+/gu) ?? []) {
      streak = compliance.test(word) ? [...streak, now] : [];
      if (streak.length >= 3) return 'compliance';
    }
    if (final) lastResult = { time: now, tail, streak, phrase: phrase.split(' ').slice(-4).join(' ') };
    return null;
  };
}
