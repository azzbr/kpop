import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ScreenFrame from './ui/ScreenFrame';
import ConfettiBurst from './ConfettiBurst';
import DoodleCanvas from './draw/DoodleCanvas';
import type { DoodleHandle } from './draw/DoodleCanvas';
import { PLAN_PREFIX, deleteDoodle, getDoodle, saveDoodle } from './draw/doodleStore';
import { Cover, Planet, Rocket } from './plans/planArt';
import {
  MAX_PLANS, MAX_STEPS, PLANS_KEY, PROUD_MAX, STEP_MAX, TITLE_MAX, WHENS,
  addStep, canLaunch, doneSteps, inSky, inWork, launch, newPlan, nextStep, progressOf, readPlans, realSteps, removeStep, reopen, tick, titleOf, writeStep,
} from './plans/plansLogic';
import type { Plan } from './plans/plansLogic';
import { PROJECT_IDEAS, PROJECT_KINDS, kindOf } from '../data/projectIdeas';
import type { ProjectIdea, ProjectKind } from '../data/projectIdeas';
import { localDateKey } from '../utils/dates';
import { playClick, playCoin, playPop, playUnlock, playWin } from '../utils/sounds';
import { useSafeTimeout } from '../utils/useSafeTimeout';

// 🚀 My Future Projects: she plans things to do away from the screen. Each plan is a rocket, every
// ticked step moves it on, and a finished one becomes a planet in her sky. No XP or coins: only she
// knows whether a step is really done. Nothing leaves the device.

type View = { at: 'home' } | { at: 'kinds' } | { at: 'ideas'; kind: ProjectKind } | { at: 'plan'; id: string };
const read = () => { try { return readPlans(localStorage.getItem(PLANS_KEY)); } catch { return []; } };
const BIG = 'min-h-[56px] rounded-full px-6 font-fredoka text-xl shadow-[0_5px_0_rgba(0,0,0,.25)] active:translate-y-1 active:shadow-none';
const CARD = 'rounded-3xl bg-white text-violet-950 shadow-[0_6px_0_rgba(20,8,60,.35)]';
const dayText = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };

/** Her drawing for a plan, or the picture of its kind. */
function PlanPicture({ plan, version = 0, className = '' }: { plan: Plan; version?: number; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!plan.drawn) return;
    let made = '', live = true;
    void getDoodle(PLAN_PREFIX + plan.id).then(d => { if (d && live) setUrl(made = URL.createObjectURL(d.image)); });
    return () => { live = false; setUrl(null); if (made) URL.revokeObjectURL(made); };
  }, [plan.id, plan.drawn, version]);
  return plan.drawn && url ? <img src={url} alt="" className={`object-cover ${className}`} draggable={false} /> : <Cover kind={plan.kind} className={className} />;
}

/** The way to the planet: a dotted path with the rocket on it. */
function Track({ plan }: { plan: Plan }) {
  const at = progressOf(plan), n = realSteps(plan).length;
  return (
    <div className="relative h-11" role="img" aria-label={`${doneSteps(plan)} of ${n} steps done`}>
      <div className="absolute inset-x-1 top-1/2 h-3 -translate-y-1/2 rounded-full bg-violet-100" />
      <div className="absolute left-1 top-1/2 h-3 -translate-y-1/2 rounded-full transition-[width] duration-500" style={{ width: `calc((100% - 48px) * ${at} + 12px)`, background: kindOf(plan.kind).color }} />
      <Planet kind={plan.kind} className={`absolute right-0 top-1/2 h-9 -translate-y-1/2 transition-opacity ${at === 1 ? '' : 'opacity-35'}`} />
      <div className="absolute top-1/2 -translate-y-1/2 transition-[left] duration-500 ease-out" style={{ left: `calc((100% - 92px) * ${at})` }}><Rocket kind={plan.kind} burning={at > 0 && at < 1} className="h-8" /></div>
    </div>
  );
}

function Sky({ plans, onOpen }: { plans: Plan[]; onOpen: (id: string) => void }) {
  return (
    <section aria-label="My sky" className="relative mb-6 overflow-hidden rounded-[28px] p-4 text-white" style={{ background: 'linear-gradient(#0d1240,#3b2a86 75%,#6a3f9f)' }}>
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={`${(i * 61.8) % 100}%`} cy={`${(i * 37.3) % 100}%`} r={1 + (i % 3) * 0.6} fill="#fff" opacity={0.35 + (i % 4) * 0.15} />)}</svg>
      <h2 className="relative font-fredoka text-2xl">My sky</h2>
      {plans.length ? (
        <ul className="relative mt-1 flex flex-wrap gap-x-2 gap-y-3">
          {plans.map((p, i) => (
            <li key={p.id} style={{ marginTop: i % 2 ? 14 : 0 }}>
              <button onClick={() => { playPop(); onOpen(p.id); }} className="flex w-24 flex-col items-center gap-1 rounded-2xl p-1 active:scale-95 sm:w-28">
                <Planet kind={p.kind} className="h-16 w-20 sm:h-20 sm:w-24" /><span className="line-clamp-2 text-center font-nunito text-base font-bold leading-tight">{titleOf(p)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="relative mt-1 flex items-center gap-4">
          <svg viewBox="0 0 120 60" className="h-16 shrink-0" aria-hidden="true"><circle cx="30" cy="32" r="20" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="5 8" strokeLinecap="round" opacity=".7" /><circle cx="86" cy="24" r="14" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="5 8" strokeLinecap="round" opacity=".5" /></svg>
          <p className="font-nunito text-lg leading-snug text-violet-100">Every plan you finish becomes a planet up here.</p>
        </div>
      )}
    </section>
  );
}

export default function MyProjects() {
  const [plans, setPlans] = useState<Plan[]>(read);
  const [view, setView] = useState<View>({ at: 'home' });
  const [drawing, setDrawing] = useState<{ id: string; image: Blob | null } | null>(null);
  const [version, setVersion] = useState(0);
  const [flying, setFlying] = useState<Plan | null>(null);
  const [sure, setSure] = useState(false);
  const canvas = useRef<DoodleHandle>(null);
  const later = useSafeTimeout();

  useEffect(() => { try { localStorage.setItem(PLANS_KEY, JSON.stringify(plans)); } catch { /* private mode: kept for this visit */ } }, [plans]);
  const go = useCallback((v: View) => { setSure(false); setView(v); window.scrollTo(0, 0); }, []);
  const change = (id: string, f: (p: Plan) => Plan) => setPlans(l => l.map(p => (p.id === id ? f(p) : p)));

  const create = (kind: ProjectKind, idea?: ProjectIdea) => {
    playCoin();
    const p = newPlan(`${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, kind, localDateKey(), idea);
    setPlans(l => [p, ...l]);
    go({ at: 'plan', id: p.id });
  };
  const remove = (id: string) => { playPop(); setPlans(l => l.filter(p => p.id !== id)); void deleteDoodle(PLAN_PREFIX + id); go({ at: 'home' }); };
  const start = (p: Plan) => {
    const up = launch(p, localDateKey());
    if (up === p) return;
    playUnlock();
    change(p.id, () => up);
    setFlying(up);
    later(playWin, 1300);
  };
  const startDrawing = async (p: Plan) => { playClick(); setDrawing({ id: p.id, image: p.drawn ? (await getDoodle(PLAN_PREFIX + p.id))?.image ?? null : null }); };
  const keepDrawing = async () => {
    const c = canvas.current, d = drawing;
    if (!c || !d) return;
    const image = c.isEmpty() && !d.image ? null : await c.toBlob(), now = Date.now();
    if (image && await saveDoodle({ id: PLAN_PREFIX + d.id, created: now, updated: now, background: '#ffffff', image, thumb: c.thumbnail() })) { playCoin(); change(d.id, p => ({ ...p, drawn: true })); setVersion(v => v + 1); }
    setDrawing(null);
  };

  const open = view.at === 'plan' ? plans.find(p => p.id === view.id) : undefined;
  // Back (also Android's gesture) first closes what lies on top.
  const back = drawing ? () => setDrawing(null) : flying ? () => { setFlying(null); go({ at: 'home' }); } : view.at === 'home' ? undefined : view.at === 'ideas' ? () => go({ at: 'kinds' }) : () => go({ at: 'home' });
  const work = inWork(plans), sky = inSky(plans), full = plans.length >= MAX_PLANS;

  return (
    <ScreenFrame title="My Future Projects" icon="🚀" onBack={back}>
      {view.at === 'home' && (
        <>
          <Sky plans={sky} onOpen={id => go({ at: 'plan', id })} />
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="mr-auto font-fredoka text-2xl">On the launch pad</h2>
            <button onClick={() => { playClick(); go({ at: 'kinds' }); }} disabled={full} className={`${BIG} bg-yellow-300 text-violet-950 disabled:opacity-50`}>＋ New project</button>
          </div>
          {full && <p className="mb-3 font-nunito text-lg">You have {MAX_PLANS} projects! Delete one to make room for a new one.</p>}
          {work.length ? (
            <ul className="grid gap-4 pb-8 sm:grid-cols-2">
              {work.map(p => (
                <li key={p.id}>
                  <button onClick={() => { playClick(); go({ at: 'plan', id: p.id }); }} className={`${CARD} block w-full overflow-hidden text-left active:translate-y-1`}>
                    <PlanPicture plan={p} version={version} className="block aspect-[16/9] w-full" />
                    <span className="block p-4">
                      <span className="flex items-start gap-2"><span className="mr-auto font-fredoka text-2xl leading-tight">{titleOf(p)}</span><span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 font-nunito text-sm font-bold text-violet-800">{WHENS[p.when]}</span></span>
                      <span className="my-2 block"><Track plan={p} /></span>
                      <span className="block font-nunito text-lg leading-snug">{canLaunch(p) ? 'All steps done. Ready for launch!' : nextStep(p) ? <><b>Next:</b> {nextStep(p)}</> : 'Write down the first step.'}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className={`${CARD} mb-8 flex flex-col items-center gap-2 p-6 text-center`}>
              <Rocket kind="art" className="h-20 -rotate-12" />
              <p className="font-fredoka text-2xl">What do you want to make one day?</p>
              <p className="max-w-md font-nunito text-lg">A castle, a comic, a magic show… Write it down, split it into small steps and tick them off.</p>
            </div>
          )}
        </>
      )}

      {view.at === 'kinds' && (
        <div className="pb-8">
          <h2 className="mb-4 font-fredoka text-2xl">What kind of project is it?</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {PROJECT_KINDS.map(k => (
              <button key={k.id} onClick={() => { playPop(); go({ at: 'ideas', kind: k.id }); }} className={`${CARD} overflow-hidden active:translate-y-1`}>
                <Cover kind={k.id} className="block aspect-[4/3] w-full" /><span className="block px-2 py-3 font-fredoka text-lg leading-tight">{k.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {view.at === 'ideas' && (
        <div className="pb-8">
          <button onClick={() => create(view.kind)} className={`${CARD} mb-5 flex w-full items-center gap-4 overflow-hidden text-left active:translate-y-1`}>
            <Cover kind={view.kind} className="min-h-28 w-36 shrink-0 self-stretch" /><span className="py-3 pr-4"><span className="block font-fredoka text-2xl">I have my own idea</span><span className="block font-nunito text-lg">Start with an empty plan.</span></span>
          </button>
          <h2 className="mb-3 font-fredoka text-2xl">Or take one of these</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {PROJECT_IDEAS[view.kind].map(idea => (
              <li key={idea.title}>
                <button onClick={() => create(view.kind, idea)} className={`${CARD} h-full w-full p-4 text-left active:translate-y-1`}>
                  <span className="block font-fredoka text-xl leading-tight">{idea.title}</span>
                  <span className="mt-2 block space-y-1 font-nunito text-base leading-snug">
                    {idea.steps.map((s, i) => <span key={s} className="flex gap-2"><b className="w-4 shrink-0 text-right" style={{ color: kindOf(view.kind).deep }}>{i + 1}</b>{s}</span>)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open && (
        <div className="pb-10" key={open.id}>
          <div className={`${CARD} overflow-hidden`}>
            <div className="sm:flex">
              <div className="relative sm:w-[46%]">
                <PlanPicture plan={open} version={version} className="block aspect-[4/3] w-full" />
                <button onClick={() => void startDrawing(open)} className="absolute bottom-3 right-3 min-h-[48px] rounded-full bg-white px-4 font-fredoka text-lg text-violet-950 shadow-lg">✏️ {open.drawn ? 'Change my picture' : 'Draw it'}</button>
              </div>
              <div className="flex-1 p-4 sm:p-5">
                {open.finished ? (
                  <><h2 className="font-fredoka text-3xl leading-tight">{titleOf(open)}</h2><p className="mt-1 font-nunito text-lg">Finished on {dayText(open.finished)}</p></>
                ) : (
                  <>
                    <label className="block font-fredoka text-lg text-violet-700" htmlFor="plan-title">My project</label>
                    <input id="plan-title" value={open.title} maxLength={TITLE_MAX} placeholder={titleOf(open)} autoComplete="off" onChange={e => change(open.id, p => ({ ...p, title: e.target.value }))}
                      className="min-h-[52px] w-full rounded-2xl border-2 border-violet-200 bg-violet-50 px-4 font-fredoka text-xl text-violet-950 outline-none focus:border-violet-500" />
                    <div className="mt-4 font-fredoka text-lg text-violet-700" id="plan-when">When?</div>
                    <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="plan-when">
                      {WHENS.map((w, i) => <button key={w} aria-pressed={open.when === i} onClick={() => { playClick(); change(open.id, p => ({ ...p, when: i })); }} className={`min-h-[48px] rounded-2xl px-2 font-nunito text-base font-bold ${open.when === i ? 'bg-violet-700 text-white' : 'bg-violet-100 text-violet-900'}`}>{w}</button>)}
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="px-4 pb-5 pt-2 sm:px-5">
              <Track plan={open} />
              <h3 className="mb-2 mt-2 font-fredoka text-2xl">{open.finished ? 'What I did' : 'My steps'}</h3>
              <ol className="space-y-2">
                {open.steps.map((s, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-2xl p-1.5 ${s.done ? 'bg-green-50' : 'bg-violet-50'}`}>
                    <button role="checkbox" aria-checked={s.done} aria-label={`Step ${i + 1} done`} disabled={!!open.finished || !s.text.trim()} onClick={() => { if (s.done) playClick(); else playCoin(); change(open.id, p => tick(p, i)); }}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-[3px] font-fredoka text-2xl ${s.done ? 'border-green-500 bg-green-500 text-white' : 'border-violet-300 bg-white text-violet-300 disabled:opacity-50'}`}>{s.done ? '✓' : i + 1}</button>
                    {open.finished ? <span className="flex-1 px-2 font-nunito text-lg font-semibold">{s.text}</span> : (
                      <>
                        {/* The hidden text gives the box its height, so a long step wraps instead of being cut off. */}
                        <span className="relative min-w-0 flex-1 font-nunito text-lg font-semibold leading-snug">
                          <span aria-hidden="true" className="invisible block min-h-[48px] whitespace-pre-wrap break-words px-2 py-[11px]">{s.text || ' '}</span>
                          <textarea value={s.text} rows={1} maxLength={STEP_MAX} aria-label={`Step ${i + 1}`} autoComplete="off" placeholder={i ? 'And then?' : 'What comes first?'} onChange={e => change(open.id, p => writeStep(p, i, e.target.value.replace(/\n/g, ' ')))}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
                            className={`absolute inset-0 h-full w-full resize-none overflow-hidden rounded-xl bg-transparent px-2 py-[11px] font-semibold leading-snug text-violet-950 outline-none placeholder:text-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-400 ${s.done ? 'line-through decoration-green-500 decoration-2' : ''}`} />
                        </span>
                        <button aria-label={`Remove step ${i + 1}`} onClick={() => { playClick(); change(open.id, p => removeStep(p, i)); }} className="h-11 w-11 shrink-0 rounded-xl font-fredoka text-xl text-violet-500">✕</button>
                      </>
                    )}
                  </li>
                ))}
              </ol>
              {open.finished ? (
                <>
                  <label htmlFor="plan-proud" className="mb-1 mt-5 block font-fredoka text-xl">What are you proud of?</label>
                  <textarea id="plan-proud" rows={3} maxLength={PROUD_MAX} value={open.proud ?? ''} placeholder="I am proud that…" onChange={e => change(open.id, p => ({ ...p, proud: e.target.value }))}
                    className="w-full rounded-2xl border-2 border-violet-200 bg-violet-50 p-3 font-nunito text-lg text-violet-950 outline-none focus:border-violet-500" />
                </>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {open.steps.length < MAX_STEPS && <button onClick={() => { playPop(); change(open.id, addStep); }} className="min-h-[52px] rounded-full bg-violet-100 px-5 font-fredoka text-lg text-violet-900">＋ Add a step</button>}
                  <button onClick={() => start(open)} disabled={!canLaunch(open)} className={`${BIG} ml-auto bg-gradient-to-r from-orange-500 to-pink-600 text-white disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-600 disabled:shadow-none`}>🚀 Launch it!</button>
                </div>
              )}
              {!open.finished && !canLaunch(open) && <p className="mt-2 text-right font-nunito text-base text-violet-700">Tick every step and it is ready for launch.</p>}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {open.finished && <button onClick={() => { playClick(); change(open.id, reopen); }} className="min-h-[48px] rounded-full bg-white/20 px-5 font-fredoka text-lg">Work on it some more</button>}
            <button onClick={() => { if (sure) remove(open.id); else { playClick(); setSure(true); } }} className={`min-h-[48px] rounded-full px-5 font-fredoka text-lg ${sure ? 'bg-red-600 text-white' : 'bg-white/20'}`}>{sure ? 'Tap again to delete it' : '🗑️ Delete this project'}</button>
          </div>
        </div>
      )}

      {drawing && (
        <div className="arcade-bg fixed inset-0 z-40 flex flex-col gap-2 p-3 text-white" role="dialog" aria-label="Draw my project" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))', paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className="flex items-center gap-3">
            <button onClick={() => { playClick(); setDrawing(null); }} className="min-h-[48px] rounded-full bg-white/15 px-5 font-fredoka text-lg">Cancel</button>
            <h2 className="flex-1 truncate text-center font-fredoka text-xl">My picture</h2>
            <button onClick={() => void keepDrawing()} className="min-h-[48px] rounded-full bg-green-500 px-6 font-fredoka text-lg">✓ Done</button>
          </div>
          <div className="min-h-0 flex-1"><DoodleCanvas ref={canvas} background="#ffffff" initialImage={drawing.image} /></div>
        </div>
      )}

      <AnimatePresence>
        {flying && (
          <motion.div key="launch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="Launch" className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white" style={{ background: 'linear-gradient(#0d1240,#3b2a86 70%,#8a4bb0)' }}>
            <svg className="absolute inset-0 h-full w-full" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <circle key={i} cx={`${(i * 61.8) % 100}%`} cy={`${(i * 37.3) % 100}%`} r={1.2 + (i % 3) * 0.8} fill="#fff" opacity={0.3 + (i % 4) * 0.17} />)}</svg>
            <motion.div initial={{ y: '65vh' }} animate={{ y: '-75vh' }} transition={{ duration: 1.5, ease: [0.5, 0, 0.7, 0.4] }} className="absolute" aria-hidden="true"><div className="-rotate-90"><Rocket kind={flying.kind} burning className="h-28" /></div></motion.div>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.3, type: 'spring', stiffness: 180, damping: 12 }} className="relative"><Planet kind={flying.kind} className="h-52" /></motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }} className="relative">
              <p className="mt-3 font-fredoka text-4xl">You did it!</p>
              <p className="mx-auto mt-2 max-w-md font-nunito text-xl">“{titleOf(flying)}” is a planet in your sky now.</p>
              <button onClick={() => { playClick(); setFlying(null); go({ at: 'home' }); }} className={`${BIG} mt-6 bg-yellow-300 text-violet-950`}>See my sky</button>
            </motion.div>
            <LateConfetti />
          </motion.div>
        )}
      </AnimatePresence>
    </ScreenFrame>
  );
}

function LateConfetti() {
  const [on, setOn] = useState(false), later = useSafeTimeout();
  useEffect(() => { later(() => setOn(true), 1300); }, [later]);
  return on ? <ConfettiBurst count={60} /> : null;
}
