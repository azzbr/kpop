import { describe, expect, it } from 'vitest';
import { PROJECT_IDEAS, PROJECT_KINDS } from '../../data/projectIdeas';
import { isClean } from '../../utils/cleanText';
import { MAX_STEPS, STEP_MAX, TITLE_MAX, addStep, canLaunch, doneSteps, inSky, inWork, launch, newPlan, nextStep, progressOf, readPlans, removeStep, reopen, tick, titleOf, writeStep } from './plansLogic';

const plan = () => newPlan('a', 'build', '2027-01-05', PROJECT_IDEAS.build[0]);
const all = (p = plan()) => p.steps.reduce((q, _, i) => tick(q, i), p);

describe('project ideas', () => {
  it('has five ideas of five steps for every kind, all different and short enough', () => {
    const titles = new Set<string>();
    for (const k of PROJECT_KINDS) {
      expect(PROJECT_IDEAS[k.id], k.id).toHaveLength(5);
      for (const idea of PROJECT_IDEAS[k.id]) {
        titles.add(idea.title);
        expect(idea.title.length, idea.title).toBeLessThanOrEqual(TITLE_MAX);
        expect(idea.steps, idea.title).toHaveLength(5);
        for (const s of idea.steps) { expect(s.length, s).toBeLessThanOrEqual(STEP_MAX); expect(isClean(s), s).toBe(true); }
      }
    }
    expect(titles.size).toBe(PROJECT_KINDS.length * 5);
  });
  it('asks for a grown-up wherever something is cut, baked or blended', () => {
    for (const k of PROJECT_KINDS) for (const i of PROJECT_IDEAS[k.id]) if (/oven|bake|blend|knife|cut (the|them)/i.test(i.steps.join(' '))) expect(i.steps.join(' '), i.title).toMatch(/grown-up/);
  });
});

describe('a plan', () => {
  it('moves along with every tick and says what is next', () => {
    let p = plan();
    expect([progressOf(p), nextStep(p), canLaunch(p)]).toEqual([0, 'Collect big boxes', false]);
    p = tick(p, 0);
    expect([doneSteps(p), progressOf(p), nextStep(p)]).toEqual([1, 0.2, 'Draw a plan with doors and windows']);
    expect(progressOf(tick(p, 0))).toBe(0);
  });
  it('an empty line is not a step: it cannot be ticked and does not hold up the launch', () => {
    let p = addStep(all());
    expect(progressOf(p)).toBe(1);
    p = tick(p, 5);
    expect(p.steps[5].done).toBe(false);
    expect(launch(p, '2027-02-01').steps).toHaveLength(5);
    expect(canLaunch(newPlan('b', 'art', '2027-01-05'))).toBe(false);
    // Rubbing out a ticked step takes the tick away.
    expect(writeStep(all(), 1, ' ').steps[1].done).toBe(false);
  });
  it('launches only when all is done, and can come back', () => {
    expect(launch(plan(), '2027-02-01').finished).toBeUndefined();
    const up = launch(all(), '2027-02-01');
    expect([up.finished, inSky([up, plan()]).length, inWork([up, plan()]).length]).toEqual(['2027-02-01', 1, 1]);
    expect(reopen(up).finished).toBeUndefined();
    expect(doneSteps(reopen(up))).toBe(5);
  });
  it('keeps to the limits and always has a name', () => {
    let p = plan();
    for (let i = 0; i < 20; i++) p = addStep(p);
    expect(p.steps).toHaveLength(MAX_STEPS);
    expect(removeStep(p, 0).steps).toHaveLength(MAX_STEPS - 1);
    expect(titleOf(newPlan('b', 'story', '2027-01-05'))).toBe('My story plan');
  });
});

describe('saved plans', () => {
  it('come back as they were', () => {
    const list = [launch(all(), '2027-02-01'), tick(plan(), 1)].map((p, i) => ({ ...p, id: `p${i}`, drawn: i === 0 }));
    expect(readPlans(JSON.stringify(list))).toEqual(list);
  });
  it('a broken save never breaks the page', () => {
    for (const bad of [null, '', 'x', '{}', '[1,null,{"id":"a"}]', '[{"id":"a","kind":"spaceship"}]']) expect(readPlans(bad)).toEqual([]);
    expect(readPlans('[{"id":"a","kind":"art","steps":[{"text":5},7],"when":99,"made":"soon"}]')).toEqual([{ id: 'a', kind: 'art', title: '', steps: [{ text: '', done: false }], when: 0, drawn: false, made: '2027-01-01' }]);
  });
});
