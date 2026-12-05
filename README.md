# SafeWord

SafeWord listens for spoken digit sequences, rapid agreement, and panic phrases. It pauses listening at the first match and shows your private question. If the caller cannot answer, SafeWord can display a simulated call drop and SMS confirmation.

[Open SafeWord](https://safeword-tau.vercel.app/)

## Run locally

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory app
```

Open [SafeWord on localhost](http://127.0.0.1:8765/) directly in an up-to-date desktop Google Chrome tab. Embedded previews and browsers without on-device speech support can report that private listening is unavailable. The first start may download Chrome’s English speech pack. Grant microphone permission and use headphones to keep the caller’s audio out of the microphone. Test phone or video call microphone access on the device you’ll present with.

SafeWord uses only the browser’s local speech recognition mode. The web page cannot end a call in another app or distinguish speakers in the microphone feed. The escape screen and SMS are simulations. Setup stores three fields on the device. Clear site data to reset them.

## Demo

1. Set up a secret question, answer, and contact. Select **Start listening** and wait for **Listening**.
2. Say “four nine two seven six one.” Repeat the demo at least ten times on the stage device. Time from the fourth digit to the interrupt.
3. Select **Ask the codeword**, then **They didn’t**, then **Show call drop**. The simulated SMS confirmation uses your contact’s name.
4. If private listening fails, open [demo mode](http://127.0.0.1:8765/?demo=1) and select **Run sample alert** after the error. You can also press **F8** after setup. Both open the same interrupt screen.

Run detector tests with `node --test tests/detect.test.mjs`. Vercel deploys the `main` branch using the included configuration, which publishes only `app/`.
