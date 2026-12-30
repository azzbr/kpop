// 🚀 My Future Projects: her plans, their steps and what is finished. Pure rules, no React.
// Everything stays on this device (content key `my_plans`); her pictures are in the Doodle Pad's database.
import { PROJECT_KINDS, kindOf } from '../../data/projectIdeas';
import type { ProjectIdea, ProjectKind } from '../../data/projectIdeas';

export const PLANS_KEY = 'my_plans';
export const MAX_PLANS = 30;
export const MAX_STEPS = 10;
export const TITLE_MAX = 40;
export const STEP_MAX = 70;
export const PROUD_MAX = 160;
export const WHENS = ['This week', 'This month', 'In the holidays', 'One day'] as const;

export interface Step { text: string; done: boolean }
export interface Plan {
  id: string; title: string; kind: ProjectKind; steps: Step[]; when: number;
  /** She drew a picture for it (doodleStore, `plan-<id>`). */
  drawn: boolean;
  /** The day she started it and the day she finished it (YYYY-MM-DD). */
  made: string; finished?: string;
  /** What she is proud of, written after the launch. */
  proud?: string;
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const isKind = (v: unknown): v is ProjectKind => PROJECT_KINDS.some(k => k.id === v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);

/** Reads the saved plans; anything broken is left out instead of breaking the page. */
export function readPlans(raw: string | null): Plan[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list.flatMap((p): Plan[] => {
      if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id || seen.has(p.id) || !isKind(p.kind)) return [];
      seen.add(p.id);
      const steps = (Array.isArray(p.steps) ? p.steps : []).filter((s: unknown) => s && typeof s === 'object').slice(0, MAX_STEPS).map((s: { text?: unknown; done?: unknown }) => ({ text: text(s.text, STEP_MAX), done: s.done === true }));
      return [{ id: p.id, title: text(p.title, TITLE_MAX), kind: p.kind, steps, when: WHENS[p.when] ? p.when : 0, drawn: p.drawn === true, made: isDay(p.made) ? p.made : '2027-01-01',
        ...(isDay(p.finished) ? { finished: p.finished } : {}), ...(p.proud ? { proud: text(p.proud, PROUD_MAX) } : {}) }];
    }).slice(0, MAX_PLANS);
  } catch { return []; }
}

export const newPlan = (id: string, kind: ProjectKind, today: string, idea?: ProjectIdea): Plan => ({
  id, kind, title: idea?.title ?? '', steps: (idea?.steps ?? ['']).slice(0, MAX_STEPS).map(t => ({ text: t, done: false })), when: 0, drawn: false, made: today,
});

/** Steps that say something: an empty line is not a step yet. */
export const realSteps = (p: Plan) => p.steps.filter(s => s.text.trim());
export const doneSteps = (p: Plan) => realSteps(p).filter(s => s.done).length;
/** How far the rocket is, 0–1. */
export const progressOf = (p: Plan) => { const n = realSteps(p).length; return p.finished ? 1 : n ? doneSteps(p) / n : 0; };
export const nextStep = (p: Plan) => realSteps(p).find(s => !s.done)?.text;
export const canLaunch = (p: Plan) => !p.finished && realSteps(p).length > 0 && progressOf(p) === 1;
export const titleOf = (p: Plan) => p.title.trim() || `My ${kindOf(p.kind).name.toLowerCase()} plan`;

export const tick = (p: Plan, i: number): Plan => ({ ...p, steps: p.steps.map((s, k) => (k === i && s.text.trim() ? { ...s, done: !s.done } : s)) });
export const writeStep = (p: Plan, i: number, t: string): Plan => ({ ...p, steps: p.steps.map((s, k) => (k === i ? { text: t.slice(0, STEP_MAX), done: s.done && !!t.trim() } : s)) });
export const addStep = (p: Plan): Plan => (p.steps.length >= MAX_STEPS ? p : { ...p, steps: [...p.steps, { text: '', done: false }] });
export const removeStep = (p: Plan, i: number): Plan => ({ ...p, steps: p.steps.filter((_, k) => k !== i) });
/** Launched: the empty lines go, the day is kept. */
export const launch = (p: Plan, today: string): Plan => (canLaunch(p) ? { ...p, steps: realSteps(p), finished: today } : p);
/** Back to the workshop, with everything ticked as it was. */
export const reopen = (p: Plan): Plan => { const q = { ...p }; delete q.finished; return q; };

/** Workshop first (the newest on top), then the sky in the order of the launches. */
export const inWork = (list: Plan[]) => list.filter(p => !p.finished);
export const inSky = (list: Plan[]) => list.filter(p => p.finished).sort((a, b) => a.finished!.localeCompare(b.finished!));
