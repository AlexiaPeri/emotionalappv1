# Repetition loop: how it works

The core of Emerge: the user says a sentence, the app repeats it back with
the pronouns swapped ("I'm angry" → "You're angry"), then listens again.

```
listen ──▶ end of turn ──▶ reflect pronouns ──▶ speak ──▶ listen …
```

## Web (`index.html`)

| Step | File | Notes |
|---|---|---|
| Microphone + speech recognition | `js/deepgram-recognition.js` | Deepgram Flux over WebSocket. Streams silence while the app speaks, closes after 20 s of pause, buffers the mic while reconnecting, reopens the mic if it disappears. |
| End of turn | `TURN_DETECTION` in `js/deepgram-recognition.js` | `eagerEotThreshold` (early guess, used to prepare the voice) and `eotThreshold` (confirmation, triggers the repetition). Raise `eotThreshold` if sentences get cut; lower it if the app feels slow. |
| Pronoun reflection | `js/pronouns.js` | Pure functions, no browser APIs. Tests: `tests/pronouns.test.mjs`. |
| Repetition voice | `js/repetition-voice.js` | Gemini streaming TTS: prefetch, cache, first-audio/stall timeouts. Delivery style presets live server-side in `api/tts.js` (`STYLE_PRESETS`). |
| Orchestration | `js/app.js` (`handleRecognizedText`, `speakText`, `prefetchRepetition`) | Pauses recognition, speaks, resumes. Falls back to the browser voice if Gemini fails. |
| Server | `api/tts.js`, `api/deepgram-token.js`, shared helpers in `api/_lib/http.js` | |

Fallback: when Deepgram is unavailable, the Chrome Web Speech API is used
(`initSpeechRecognition` in `js/app.js`). It is less reliable; treat it as a
last resort.

### Measuring

- Add `?debug=voice` to the URL: an overlay shows the delay between the end
  of a sentence and the start of the repetition (median, p90, max).
- In the browser console: `emergeVoiceStats()`.

### Trying voice variants without a redeploy

- `?voiceStyle=reflective` (default), `grounded` or `neutral`
- `?voiceModel=flash` for the higher-fidelity (slower) Gemini model
- Voice lab: `voice-lab.html?style=grounded`

## iPhone (`ios/Emerge`)

| Step | File |
|---|---|
| Loop, microphone, end of turn | `Voice/VoiceLoopController.swift` (Apple SpeechAnalyzer, on device) |
| End-of-turn tuning | `endpointSilence`, `endpointSilenceAfterPunctuation`, `endpointMaxWait` in `VoiceLoopController` |
| Pronoun reflection | `Voice/PronounTransformer.swift`: a port of `js/pronouns.js` (English). Keep both identical; tests share the same phrases. |
| Voice | `Voice/SpeechSpeaker.swift` (AVSpeechSynthesizer) |

The microphone engine runs for the whole session; buffers are dropped while
the app speaks. Calls, Siri and audio route changes rebuild the pipeline.

## Rules when changing the loop

1. Change one thing at a time and test with real speech, ideally a long
   session, not only a few sentences.
2. Any new pronoun rule gets a test phrase on both web and iPhone.
3. Check `?debug=voice` before and after: latency must not regress.
