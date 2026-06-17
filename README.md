# MyGuardian

A personal safety web app that passively listens for **custom distress phrases** and **ambient threat sounds** — gunshots, screaming, breaking glass, explosions — and alerts your trusted circle with your location, the time, and what triggered the alarm.

Everything privacy-critical runs **on-device**: the threat-sound classifier is a vendored [YAMNet](https://github.com/tensorflow/models/tree/master/research/audioset/yamnet) model executed in the browser with TensorFlow.js. Raw audio never leaves your device.

## Features

- **Onboarding with interactive sound demos** — a light, mobile-first walkthrough that explains how MyGuardian works and lets you **play real sample threat sounds** (gunshot, scream, breaking glass, explosion). Each clip is analysed live by the same on-device model, so you see it detect the sound in real time before you ever rely on it. Replayable any time from Settings.
- **Guard mode** — one tap arms passive listening for phrases and threat sounds.
- **Custom distress phrases** — add phrases like *"the red kettle is boiling"*; matching is fuzzy (Levenshtein over word windows), so close transcriptions still trigger.
- **Ambient threat sound detection** — on-device YAMNet (521 AudioSet classes) with curated threat profiles:
  - Gunshot / machine gun / fusillade / artillery
  - Explosion
  - Screaming
  - Glass breaking / shattering / smashing
  - Per-profile thresholds across three sensitivity levels, and consecutive-window requirements for sustained sounds to suppress false positives.
- **Trusted circle** — contacts who get alerted with a Google Maps location link, timestamp, and trigger type.
- **Cancel window** — a configurable countdown (default 10 s) to cancel false alarms before anything is sent, with an optional audible siren.
- **Manual SOS** — one tap to alert the circle immediately.
- **Alert delivery**
  - *Automatic*: configure a webhook (Twilio Function, Zapier, IFTTT, self-hosted relay) that receives a JSON payload and fans out SMS/calls.
  - *Manual fallback*: prefilled one-tap `sms:` links per contact plus the Web Share API.
- **Alert history** — every triggered, sent, and cancelled alert with location and notified contacts.
- **Live monitor** — mic level, top detected sound classes, and the most recent speech transcript while guarding.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React 19 + TypeScript + Vite + Tailwind CSS 4 (installable PWA) |
| State | Zustand with `localStorage` persistence |
| Threat sounds | YAMNet (tfjs graph model, float16-quantized, self-hosted in `public/models/yamnet`) via lazy-loaded `@tensorflow/tfjs` |
| Distress phrases | Web Speech API (`SpeechRecognition`) + fuzzy phrase matching |
| Location | Geolocation API |

A separate backend is intentionally unnecessary: detection is local, data stays local, and outbound alerting is delegated to a user-owned webhook so the app itself never stores anything server-side.

## Getting started

```bash
npm install
npm run dev
```

Open the printed URL **in Chrome or Edge** (best Web Speech API support), grant microphone access when you tap *Tap to guard*, and allow location access so alerts can include where you are. `npm run build` produces a static bundle in `dist/` you can host anywhere (HTTPS required for mic/geolocation).

### Wiring up automatic alerts

Alerts POST this JSON to the webhook you set in **Settings → Alerting**:

```json
{
  "app": "myguardian",
  "message": "🚨 MyGuardian emergency alert\n…",
  "trigger": { "kind": "sound", "threatId": "gunshot", "label": "Gunshot", "confidence": 0.82 },
  "createdAt": 1718100000000,
  "location": { "lat": 37.77, "lng": -122.41, "accuracy": 12 },
  "contacts": [{ "name": "Dami", "phone": "+15551234567" }]
}
```

A ~20-line Twilio Function (or a Zapier/IFTTT webhook) can turn that into SMS messages to each contact. Without a webhook, the app prepares prefilled SMS messages for one-tap manual sending.

## How threat sound detection works

1. Microphone audio is captured, downmixed to mono, and resampled to 16 kHz.
2. A rolling ~1 s window (15,600 samples) is classified by YAMNet roughly twice per second; scores are max-pooled over the model's internal frames.
3. Threat profiles (`src/lib/threatProfiles.ts`) group related AudioSet classes and apply sensitivity-dependent thresholds. Transient sounds (gunshots) trigger from a single window; sustained sounds (screaming) must persist across consecutive windows.
4. A trigger opens the cancel-window overlay; geolocation starts immediately so the fix is usually ready before the countdown ends.
5. After an alert resolves, a 60 s cooldown prevents one incident from spamming the circle.

The model in `public/models/yamnet/` was converted from the public AudioSet Keras weights (`storage.googleapis.com/audioset/yamnet.h5`) with `tensorflowjs_converter` (float16 quantization). See `scripts/convert-yamnet.md` for reproduction steps.

### Threat profiles were calibrated against real recordings

The detection thresholds and class groupings in `src/lib/threatProfiles.ts` aren't guesses — they were tuned empirically. Real-world recordings of each threat (and hard negatives like a crying baby, barking dog, clapping, thunderstorm) were run through the bundled model, and thresholds were placed in the gap between the lowest true-positive and the highest false-positive score:

| Threat | True positive | Closest negative |
| --- | --- | --- |
| Gunshot | ~0.96 | <0.02 |
| Explosion | ~0.99 | ~0.12 (thunderstorm) |
| Glass breaking | ~0.90 | <0.05 |
| Screaming | ~0.94 | ~0.25 (crying baby) |

Two fixes came directly out of this: the base **"Glass" AudioSet class was missing** from the glass group (the single biggest miss), and **explosion** now spans Explosion/Fireworks/Eruption/Boom rather than the lone "Explosion" class. A key finding: synthesised/game sound effects classify poorly (a synth "gunshot" scored ~0.02), while real recordings score 0.88–0.99 — so both the demo clips and the tuning are built around real-world audio. The demo clips live in `public/sounds/` (all CC0; see `public/sounds/CREDITS.md`).

## Limitations & honest caveats

- **Browsers can't listen from a locked phone.** Guarding works while the tab is open (screen on, or backgrounded with limits). A production deployment would wrap this core in Capacitor/React Native to run as a true background service — the detection logic is framework-agnostic TypeScript and ports directly.
- **Web Speech API** is vendor-implemented; on most platforms speech is processed by the OS/browser speech service (on-device on recent Android/Chrome). Threat *sound* detection is always fully local.
- **YAMNet is a general audio tagger**, not a certified gunshot detector. The sensitivity setting trades false alarms against misses; treat it as a complement to, not a substitute for, emergency services.
- MyGuardian is not a medical or life-safety certified device. In an emergency, call your local emergency number.
