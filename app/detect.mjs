const words = ['zero oh shunya', 'one ek', 'two do', 'three teen', 'four char chaar', 'five paanch', 'six chhe', 'seven saat', 'eight aath', 'nine nau'];
const spoken = new Map(words.flatMap((synonyms, digit) => synonyms.split(' ').map(word => [word, `${digit}`])));
const digit = `(?:[0-9०-९]+|${[...spoken.keys()].join('|')})`;
const runs = new RegExp(`(?<![\\p{L}\\p{N}])${digit}(?:[\\s,.()–-]+${digit})*(?![\\p{L}\\p{N}])`, 'giu');
const cues = /\b(?:otp|o[\s.-]+t[\s.-]+p|one[ -]time (?:code|password|passcode)|verification code|security code|passcode|pin|cvv|(?:credit |debit )?card number|aadhaar(?: number)?|(?:my |bank )account number|(?:mobile|phone|contact) number|number (?:to reach me|to call))\b/giu;
const phoneCue = /mobile number|phone number|contact number|number to (?:reach|call)/iu;
const compliance = /^(?:yes|yeah|yep|haan|han|ha|ji|okay|ok|हाँ|हां|जी|ठीक)$/iu;
const panic = /\b(?:i(?:['’]m| am) (?:so |really )?scared|what (?:do|should) i do|please help(?: me)?)\b|मुझे डर लग रहा है|मैं क्या करूँ|मेरी मदद करो/iu;
const windowMs = 4500;

function normalize(run) {
  return run.toLowerCase().split(/[\s,.()–-]+/u).map(word => spoken.get(word) ?? word.replace(/[०-९]/gu, n => `${n.charCodeAt(0) - 0x966}`)).join('');
}

function cardLike(digits) {
  if (digits.length !== 16 || !/^[3456]/u.test(digits)) return false;
  return [...digits].reduce((sum, digit, index) => {
    const value = Number(digit) * (index % 2 === 0 ? 2 : 1);
    return sum + (value > 9 ? value - 9 : value);
  }, 0) % 10 === 0;
}

export function createDetector() {
  let lastResult;
  let episode;

  return (transcript, final, now = performance.now()) => {
    if (lastResult && now - lastResult.time > windowMs) lastResult = undefined;
    if (episode && now - episode.progress > windowMs) episode = undefined;

    const phrase = `${lastResult?.phrase ?? ''} ${transcript}`.trim().replace(/\s+/gu, ' ');
    if (panic.test(phrase)) return 'panic';
    const prefix = lastResult?.prefix ?? '';
    const combined = `${prefix} ${transcript}`.trim();
    const prefixLength = prefix.length ? prefix.length + 1 : 0;
    let lastRun = '';
    let tail = '';
    for (const match of combined.matchAll(runs)) {
      const end = match.index + match[0].length;
      const following = combined.slice(end);
      if (/^[\s,.()–-]*$/u.test(following)) tail = match[0];
      if (end <= prefixLength) continue;
      const number = normalize(match[0]);
      if (number.length < 3) continue;
      const before = combined.slice(0, match.index);
      const cue = [...before.split(/[.;!?]/u).at(-1).matchAll(cues)].at(-1)?.[0]
        ?? following.match(/^\s*(?:is|was|for)\s+(?:my |the )?(otp|pin|cvv|verification code|phone number|mobile number)\b/iu)?.[1];
      if (phoneCue.test(cue ?? '') || /\+\s*$/u.test(before) || (!cue && /^[6-9][0-9]{9}$/u.test(number))) continue;
      if (cue?.toLowerCase() === 'cvv' || number.length >= 4 && (cue || cardLike(number))) return 'private';
      if (number.length < 4) continue;
      lastRun = number;
    }

    let streak = (lastResult?.streak ?? []).filter(time => now - time <= windowMs);
    for (const word of transcript.match(/[\p{L}\p{M}]+/gu) ?? []) {
      streak = compliance.test(word) ? [...streak, now] : [];
      if (streak.length >= 3) return 'compliance';
    }
    if (final) {
      const lead = tail ? combined.slice(0, combined.lastIndexOf(tail)) : combined;
      const spokenContext = lead.trim().split(/\s+/u).slice(-9).join(' ');
      lastResult = { time: now, prefix: `${spokenContext} ${tail}`.trim().slice(-160), streak, phrase: phrase.split(' ').slice(-4).join(' ') };
    }

    if (!lastRun) return null;
    if (!episode || (!lastRun.startsWith(episode.number) && !episode.number.startsWith(lastRun))) {
      episode = { number: lastRun, started: now, progress: now, reminded: false };
      return 'digits-warning';
    }
    if (lastRun.length <= episode.number.length) return null;
    episode.number = lastRun;
    episode.progress = now;
    if (episode.reminded) return 'continued-digits';
    if (now - episode.started >= 3000) {
      episode.reminded = true;
      return 'digits-reminder';
    }
    return null;
  };
}
