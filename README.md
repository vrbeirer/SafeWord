# SafeWord

**Stop before you share.** SafeWord gives you a moment to think when a caller rushes you to share a private code.

[Visit SafeWord](https://safeword-call.vercel.app/) · [Try the live demo](https://safeword-call.vercel.app/demo/) · [Play a sample call](https://safeword-call.vercel.app/demo/?sample=1)

## One call. One pause.

[![Play the 30-second SafeWord film](app/public/film-poster.webp)](https://safeword-call.vercel.app/safeword-film.mp4)

[Watch the 30-second launch film](https://safeword-call.vercel.app/safeword-film.mp4) · [Film storyboard](film/plan.md)

## The protection flow

```mermaid
flowchart LR
    A[Start listening] --> B[On-device speech recognition]
    B --> C{What did SafeWord hear?}
    C -->|Name spelling or a labeled phone number| B
    C -->|Unexplained digit sequence| D[Show a warning]
    D -->|Digits continue after 3 seconds| E[Show a second warning]
    E -->|More digits after the second warning| F
    C -->|Private code, panic, or rapid agreement| F[Show STOP]
    F --> G[Choose a trusted person and ask the saved question]
    G -->|Answer matches| H[Finish the check]
    G -->|Answer fails| I[Demo an exit and a simulated SMS]
```

## Demo in three moves

1. **Set up.** Add a trusted person, their relationship to you, and a private question and answer. You can choose who to check before the call or when an alert appears.
2. **Test.** Open the demo in desktop Google Chrome and click **Start listening**. Say a made-up phone number, then say “my OTP is four nine two seven six one.” Chrome may prompt you to download its English speech pack.
3. **Check.** From **STOP**, choose the person, ask their question, and try the exit. The call drop and SMS are simulated.

The microphone and detection run in the browser. Only trusted-person details are saved locally. The next milestone is testing an on-device alert in a phone app during a real call.

## Run locally

```powershell
npm ci
npm run dev
npm test
```

Vercel deploys `main` as a static React site. The landing page and `/demo/` load separately. The hero ribbon, liquid buttons, counter, and accordion are adapted from VengeanceUI. [Component credits](THIRD_PARTY_NOTICES.md)

Designed and developed by Pranav © 2026.
