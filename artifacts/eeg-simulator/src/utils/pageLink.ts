import { MONTAGES } from './montages';
import { PATTERN_BY_ID } from './patterns';
import { STATE_DEFAULTS, effective, initialToggles, switchOff, switchOn, type ToggleState } from './toggleRules';
import {
  HIGH_CUT_VALUES, LOW_CUT_VALUES, NOTCH_HZ, SENSITIVITY_VALUES, SPEED_VALUES,
  type FilterSettings, type PatientState, type Sensitivity, type Speed,
} from './simTypes';

/**
 * A page as a link (owner, 2026-11-29: "shareable page link"), so a teacher can send
 * students the exact page to read: montage, stage, patterns, sensitivity, speed and
 * filters. Readable on purpose (#m=bipolar-ap&s=n2&on=spindles&sens=7...), so the
 * link says what it shows. Not carried: recording conditions, artifact and seizure
 * settings and pattern options, which open at their defaults. The patient is
 * generated afresh, as on every load: the same page, not the same seconds.
 */
export type SharedPage = {
  montageId: string;
  toggles: ToggleState;
  sensitivity: Sensitivity;
  speed: Speed;
  filters: FilterSettings;
};

export function pageLink(p: SharedPage): string {
  const on = effective(p.toggles);
  const q = new URLSearchParams({
    m: p.montageId,
    s: p.toggles.patientState,
    sens: String(p.sensitivity),
    spd: String(p.speed),
    lf: String(p.filters.lowCutHz),
    hf: String(p.filters.highCutHz),
  });
  const added = [...on].filter(id => !STATE_DEFAULTS[p.toggles.patientState].includes(id));
  const removed = STATE_DEFAULTS[p.toggles.patientState].filter(id => !on.has(id));
  if (added.length) q.set('on', added.join(','));
  if (removed.length) q.set('off', removed.join(','));
  if (p.filters.notchHz != null) q.set('notch', '1');
  return `${location.origin}${location.pathname}#${q.toString().replace(/%2C/g, ',')}`;
}

const STATES = Object.keys(STATE_DEFAULTS) as PatientState[];
const pick = <T extends number>(list: readonly T[], v: string | null): T | undefined => {
  const n = Number(v);
  return list.find(x => x === n);
};

/**
 * The page in this load's link, if it has one; each value is checked against the
 * app's own lists and anything unknown is dropped, so a hand-edited link can only
 * ever open a page the rules allow. The patterns go through the same rules as clicks.
 */
export function readPageLink(): Partial<SharedPage> | null {
  if (typeof location === 'undefined' || location.hash.length < 2) return null;
  const q = new URLSearchParams(location.hash.slice(1));
  if (!q.has('m') && !q.has('s')) return null;
  const out: Partial<SharedPage> = {};
  const m = q.get('m');
  if (m && MONTAGES[m]) out.montageId = m;
  const s = q.get('s') as PatientState | null;
  if (s && STATES.includes(s)) {
    let t = initialToggles(s);
    for (const id of (q.get('on') ?? '').split(',')) {
      if (PATTERN_BY_ID[id] && !effective(t).has(id)) t = switchOn(t, id);
    }
    for (const id of (q.get('off') ?? '').split(',')) {
      if (effective(t).has(id)) t = switchOff(t, id);
    }
    out.toggles = t;
  }
  out.sensitivity = pick(SENSITIVITY_VALUES, q.get('sens'));
  out.speed = pick(SPEED_VALUES, q.get('spd'));
  const lf = pick(LOW_CUT_VALUES, q.get('lf'));
  const hf = pick(HIGH_CUT_VALUES, q.get('hf'));
  if (lf != null && hf != null) out.filters = { lowCutHz: lf, highCutHz: hf, notchHz: q.get('notch') ? NOTCH_HZ : null };
  return out;
}

/** Take the page out of the address once it is read, so a reload is not stuck on it. */
export function clearPageLink() {
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* not cleared; harmless */ }
}

/** Share through the device's share sheet where there is one (phones), else copy. */
export async function sharePage(url: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  try {
    if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
      await navigator.share({ title: 'EEG page', url });
      return 'shared';
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch (e) {
    return (e as Error)?.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
