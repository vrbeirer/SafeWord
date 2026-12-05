<p align="center"><img src="app/public/safeword-mark-v2.svg" width="72" height="72" alt=""></p>
<h1 align="center">SafeWord</h1>
<p align="center"><strong>Stop before you share.</strong><br>A private pause when a caller pressures you to read out a code.</p>
<p align="center"><a href="https://safeword-call.vercel.app/">Visit SafeWord</a> · <a href="https://safeword-call.vercel.app/demo/"><strong>Try the live demo</strong></a> · <a href="https://safeword-call.vercel.app/demo/?sample=1">Play a sample call</a></p>

## PromptWars Bengaluru · Fraud Shield

**Vertical: Fake calls. Stage: The hook.** SafeWord is for someone who has already answered a suspicious call and is being rushed to share an OTP or another private detail. It gives people who are scared or unfamiliar with scam tactics a clear next step in English.

## One call. One pause.

[![Play the 30-second SafeWord film](app/public/film-poster.webp)](https://safeword-call.vercel.app/safeword-film.mp4)

[Watch the 30-second film](https://safeword-call.vercel.app/safeword-film.mp4) · [See the storyboard](film/plan.md)

## During a call

![SafeWord on a sample call, showing a warning, the call flagged STOP screen, and a private question](docs/demo-flow.webp)

| Warn | Flag | Check |
| --- | --- | --- |
| An unexplained string of digits gets a warning. If the digits continue after three seconds, it gets one more. | More digits after the second warning bring up **Call flagged · STOP**. Signs of a private code, panic, or rapid agreement can trigger **STOP** immediately. | Ask the private question you saved for the person they claim to be. The demo simulates a dropped call and SMS when you choose to exit. |

<details>
<summary><strong>See the detection flow</strong></summary>

```mermaid
flowchart TD
    A[Start listening] --> B{On-device speech checks}
    B -->|Spelled name or labeled phone number| A
    B -->|Unexplained digits| C[First warning]
    C -->|Digits continue after 3 seconds| D[Second warning]
    D -->|More digits| E["Call flagged · STOP"]
    B -->|Private code, panic, or rapid agreement| E
    E --> F["Ask a trusted person's private question"]
    F -->|Answer matches| G[Finish the check]
    F -->|Answer fails| H[Simulate a call drop and SMS]
```

</details>

## Try it in a minute

1. **Add a trusted person.** Save their relationship to you and a private question and answer.
2. **Start listening in desktop Chrome.** Say “my OTP is four nine two seven six one.” Chrome may prompt you to download its English speech pack. Use the [sample call](https://safeword-call.vercel.app/demo/?sample=1) to try the flow without a mic.
3. **Check who’s calling.** Choose the person and ask the question when **STOP** appears.

## Approach and assumptions

- **AI and decision logic.** Chrome’s on-device speech model turns speech into text. Local rules use nearby words and what the user says next to decide whether to keep listening, warn, or show **STOP**.
- **Privacy.** SafeWord requires on-device speech support. It keeps audio and transcripts out of storage and saves trusted-person details in this browser. Use a verification answer you haven’t used as a password or PIN.
- **Prototype scope.** The live demo needs desktop Chrome, microphone access, and its English speech pack. The caller check depends on a shared answer. The browser demo simulates a call drop and SMS. The next milestone is an on-device alert during a real phone call.

<details>
<summary><strong>Run locally</strong></summary>

```sh
npm ci
npm run dev
npm test
npm run build
```

The tests cover warning timing, private-code alerts, ordinary phone numbers, and contact storage. The Chrome smoke test also checks the listening screen, alert focus, and the sample call. Vercel deploys `main` as a static React site. [Component credits](THIRD_PARTY_NOTICES.md)

</details>

---

<p align="center">Designed and developed by Pranav © 2026</p>
