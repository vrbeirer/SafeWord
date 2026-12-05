<p align="center"><img src="app/public/safeword-mark-v2.svg" width="72" height="72" alt=""></p>
<h1 align="center">SafeWord</h1>
<p align="center"><strong>Stop before you share.</strong><br>A private pause when a caller pressures you to read out a code.</p>
<p align="center"><a href="https://safeword-call.vercel.app/">Visit SafeWord</a> · <a href="https://safeword-call.vercel.app/demo/"><strong>Try the live demo</strong></a> · <a href="https://safeword-call.vercel.app/demo/?sample=1">Play a sample call</a></p>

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

Speech processing stays on-device. The browser saves only your trusted-person details. The next milestone is testing a private alert during a real call in a phone app.

<details>
<summary><strong>Run locally</strong></summary>

```sh
npm ci
npm run dev
npm test
```

Vercel deploys `main` as a static React site. The landing page and `/demo/` load separately. [Component credits](THIRD_PARTY_NOTICES.md)

</details>

---

<p align="center">Designed and developed by Pranav © 2026</p>
