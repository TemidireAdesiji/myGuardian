# Demo sound credits

The interactive onboarding plays short, real-world sample clips so people can
hear what MyGuardian listens for — and watch the on-device YAMNet classifier
react to them. Every clip below is **public domain / CC0** and has been trimmed
and loudness-normalized for the demo.

| File | Category | Source | License |
| --- | --- | --- | --- |
| `gunshot.wav` | Gunshot | PPSh sample from [PanderMusubi/sound-effects-library-weapons](https://github.com/PanderMusubi/sound-effects-library-weapons) (by Still North Media) | CC0 / Public Domain |
| `scream.wav` | Screaming | "screaming-and-why" (Freesound #343916) by **reitanna**, who dedicates her sounds to the public domain | CC0 |
| `glass.wav` | Glass breaking | `glass_03` from [MissLav/CC0-Public-Domain-Sounds](https://github.com/MissLav/CC0-Public-Domain-Sounds) | CC0 |
| `explosion.wav` | Explosion / blast | "Fireworks July 3, 2012" (Freesound #160563) by **daveincamas**, via the [ESC-50](https://github.com/karoldvl/ESC-50) dataset | CC0 |

These clips were chosen empirically: candidate sounds were run through the
bundled YAMNet model and the ones the model classifies most confidently on the
correct AudioSet class were selected. Notably, synthesized/retro game SFX
classified poorly (a synth "gunshot" scored ~0.02), while real recordings
scored 0.88–0.99 — which is exactly why MyGuardian's detection is tuned around
real-world audio.
