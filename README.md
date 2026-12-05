# SafeWord

SafeWord listens for signs that a caller is pressuring you to share private information. It gives a gentle warning for an unexplained digit sequence, a second warning if you’re still reading digits after three seconds, and a full-screen pause when it recognizes signs of sensitive information. Signs of panic and rapid agreement can also trigger the pause.

[Open SafeWord](https://safeword-tau.vercel.app/) · [Live demo](https://safeword-tau.vercel.app/demo/) · [Sample call](https://safeword-tau.vercel.app/demo/?sample=1)

## Try it

1. Save a name, relationship, and private question and answer for each trusted person.
2. Open the demo directly in an up-to-date desktop Google Chrome tab. Pick a person now or after an alert. Start listening and let Chrome download its English speech pack if prompted.
3. Spell a name or say “my phone number is” followed by a made-up number. Then say “my OTP is four nine two seven six one” to try the full alert.
4. Pick who you’re checking, ask the saved question, and try the simulated call drop and SMS. Use **Play sample call** from the sample link if the microphone is unavailable.

SafeWord processes speech on-device and saves trusted people in the browser. A phone app that can alert someone during a real call is the next milestone. The current browser demo can be opened alongside a call with headphones. Test microphone sharing on the device you’ll present with.

## Run locally

```powershell
npm ci
npm run dev
npm test
```

Vercel builds the static React app from `main` using `npm run build`. The landing page and demo are separate pages. The [film plan](film/plan.md) describes the new 30-second cut, which records the demo’s labeled sample call.
