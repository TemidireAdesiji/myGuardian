export interface DemoSound {
  id: string
  /** Threat profile id this clip should trip (see threatProfiles.ts). */
  threatId: string
  label: string
  blurb: string
  url: string
  /** Tailwind accent classes for the card. */
  accent: string
}

export const DEMO_SOUNDS: DemoSound[] = [
  {
    id: 'gunshot',
    threatId: 'gunshot',
    label: 'Gunshot',
    blurb: 'A sharp, percussive crack — single shots or rapid bursts.',
    url: `${import.meta.env.BASE_URL}sounds/gunshot.wav`,
    accent: 'text-rose-600 bg-rose-50 ring-rose-200',
  },
  {
    id: 'scream',
    threatId: 'scream',
    label: 'Screaming',
    blurb: 'A sustained human scream of fear or distress.',
    url: `${import.meta.env.BASE_URL}sounds/scream.wav`,
    accent: 'text-amber-600 bg-amber-50 ring-amber-200',
  },
  {
    id: 'glass',
    threatId: 'glass',
    label: 'Breaking glass',
    blurb: 'The shatter of a window or bottle — a common sign of a break-in.',
    url: `${import.meta.env.BASE_URL}sounds/glass.wav`,
    accent: 'text-sky-600 bg-sky-50 ring-sky-200',
  },
  {
    id: 'explosion',
    threatId: 'explosion',
    label: 'Explosion',
    blurb: 'A loud blast or detonation.',
    url: `${import.meta.env.BASE_URL}sounds/explosion.wav`,
    accent: 'text-orange-600 bg-orange-50 ring-orange-200',
  },
]
