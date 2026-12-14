// Settings kept on this device (Settings screen): sound, vibration and tap twice to swap, and the hidden developer
// options (Morysoft.Studio docs/developer-mode.md). Sounds are short tones made with Web Audio (no sound files), so
// they cost nothing to load and need no credits.
import { signal } from '@preact/signals';

export interface Prefs {
  sound: boolean;
  vibration: boolean;
  tapTwice: boolean;
  /** Developer mode: 7 taps on the version in Settings. Off hides the Developer section again. */
  dev: boolean;
  /** Developer: in bot games every rack is open. */
  devRacks: boolean;
  /** Developer: bot games deal nearly sorted racks, so rounds end in a few turns. */
  devSorted: boolean;
}

const KEY = 'rungly.prefs.v1';
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const defaults: Prefs = { sound: true, vibration: true, tapTwice: touch, dev: false, devRacks: false, devSorted: false };

function load(): Prefs {
  try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>) }; }
  catch { return defaults; }
}

export const prefs = signal<Prefs>(load());

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  prefs.value = { ...prefs.value, [key]: value };
  try { localStorage.setItem(KEY, JSON.stringify(prefs.value)); } catch { /* not kept */ }
}

/** Developer mode off turns every developer option off too. */
export function setDev(on: boolean): void {
  prefs.value = on ? { ...prefs.value, dev: true } : { ...prefs.value, dev: false, devRacks: false, devSorted: false };
  try { localStorage.setItem(KEY, JSON.stringify(prefs.value)); } catch { /* not kept */ }
}

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;

let audio: AudioContext | null = null;

/** Notes in Hz and their lengths in ms, played one after another. */
function tones(notes: [number, number][], volume = 0.08): void {
  if (!prefs.value.sound || typeof AudioContext === 'undefined') return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    let at = audio.currentTime;
    for (const [hz, ms] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + ms / 1000);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + ms / 1000);
      at += ms / 1000 * 0.8;
    }
  } catch { /* no sound on this device */ }
}

function buzz(pattern: number | number[]): void {
  // Browsers allow vibration only after the player has touched the page.
  const touched = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
  if (prefs.value.vibration && canVibrate && touched) navigator.vibrate(pattern);
}

/** Feedback for game events. */
export const feedback = {
  draw: () => tones([[520, 70]], 0.05),
  place: () => tones([[440, 60], [660, 80]], 0.06),
  yourTurn: () => { tones([[587, 90], [880, 140]]); buzz(40); },
  win: () => { tones([[523, 120], [659, 120], [784, 120], [1047, 260]], 0.09); buzz([60, 60, 120]); },
  lose: () => tones([[392, 160], [330, 240]], 0.06),
};
