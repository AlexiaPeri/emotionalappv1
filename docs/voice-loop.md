# Repetition loop: how it works

The core of Emerge: the user says a sentence, the app repeats it back with
the pronouns swapped ("I'm angry" → "You're angry"), then listens again.

```
listen ──▶ end of turn ──▶ reflect pronouns ──▶ speak ──▶ listen …
```

## Web (`index.html`)

| Step | File | Notes |
|---|---|---|
| Loop controller | `js/voice/voice-loop.js` | Listens, reflects, speaks, listens again. Owns one recognizer at a time and switches to the fallback if the first fails. No DOM; tested in `tests/voice-loop.test.mjs`. |
| Microphone + speech recognition | `js/voice/deepgram-recognition.js` | Deepgram Flux over WebSocket. Streams silence while the app speaks, closes after 20 s of pause, buffers the mic while reconnecting, reopens the mic if it disappears. |
| End of turn | `TURN_DETECTION` in `js/voice/deepgram-recognition.js` | `eagerEotThreshold` (early guess, used to prepare the voice) and `eotThreshold` (confirmation, triggers the repetition). Raise `eotThreshold` if sentences get cut; lower it if the app feels slow. |
| Fallback recognition | `js/voice/browser-recognition.js` | Chrome Web Speech API, same interface as Deepgram. Less reliable; a last resort. |
| Pronoun reflection | `js/voice/pronouns.js` | Pure functions, no browser APIs. Tests: `tests/pronouns.test.mjs`. |
| Repetition voice | `js/voice/repetition-voice.js` | Gemini streaming TTS: prefetch, cache, first-audio/stall timeouts. Delivery style presets live server-side in `api/tts.js` (`STYLE_PRESETS`). Fallback: `js/voice/browser-voice.js`. |
| Session | `js/session/practice-session.js` | Starts the loop after the opening, stops it for the closing, grounding or guide. |
| Server | `api/tts.js`, `api/deepgram-token.js`, shared helpers in `api/_lib/` | |

### Measuring

- Add `?debug=voice` to the URL: an overlay shows the delay between the end
  of a sentence and the start of the repetition (median, p90, max).
- In the browser console: `emergeVoiceStats()`.

### Trying voice variants without a redeploy

- `?voiceStyle=reflective` (default), `grounded` or `neutral`
- `?voiceModel=flash` for the higher-fidelity (slower) Gemini model
- Voice lab (local only, see `docs/architecture.md`): `voice-lab.html?style=grounded`

## iPhone (`ios/Emerge`)

| Step | File |
|---|---|
| Loop, microphone, end of turn | `Voice/VoiceLoopController.swift` (Apple SpeechAnalyzer, on device) |
| End-of-turn tuning | `endpointSilence`, `endpointSilenceAfterPunctuation`, `endpointMaxWait` in `VoiceLoopController` |
| Pronoun reflection | `Voice/PronounTransformer.swift`: a port of `js/voice/pronouns.js` (English). Keep both identical; tests share the same phrases. |
| Voice | `Voice/SpeechSpeaker.swift` (AVSpeechSynthesizer) |

The microphone engine runs for the whole session; buffers are dropped while
the app speaks. Calls, Siri and audio route changes rebuild the pipeline.

## Rules when changing the loop

1. Change one thing at a time and test with real speech, ideally a long
   session, not only a few sentences.
2. Any new pronoun rule gets a test phrase on both web and iPhone.
   Any change to the loop's behaviour gets a case in `tests/voice-loop.test.mjs`.
3. Check `?debug=voice` before and after: latency must not regress.
