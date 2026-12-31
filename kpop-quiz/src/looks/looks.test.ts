import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { LOOK_IDS, asLook, startLook } from './lookRules';

const here = new URL('./', import.meta.url);
const all = (id: string) => (readdirSync(new URL(`${id}/`, here), { recursive: true }) as string[]).map(f => f.replaceAll('\\', '/'));
const read = (id: string, f: string) => readFileSync(new URL(`${id}/${f}`, here), 'utf8');

describe('which look is on', () => {
  it('is Two Worlds unless another one was chosen', () => {
    expect(startLook('', null)).toEqual({ look: 'islands', save: false });
    expect(startLook('', 'market')).toEqual({ look: 'market', save: false });
    expect(startLook('?fps', 'a look that is gone')).toEqual({ look: 'islands', save: false });
  });
  it('stays the classic one for somebody who chose that', () => {
    expect(startLook('', 'classic')).toEqual({ look: null, save: false });
    expect(startLook('?look=nonsense', 'classic')).toEqual({ look: null, save: false });
  });
  it('can be switched in the address, and stays on', () => {
    expect(startLook('?look=paper', null)).toEqual({ look: 'paper', save: true });
    expect(startLook('?nosw&look=shapes', 'paper')).toEqual({ look: 'shapes', save: true });
    expect(startLook('?look=classic', 'paper')).toEqual({ look: null, save: true });
    expect(startLook('?look=nonsense', 'paper')).toEqual({ look: 'paper', save: false });
  });
  it('knows only its own names', () => {
    expect(asLook('toString')).toBeNull();
    expect(LOOK_IDS.map(asLook)).toEqual([...LOOK_IDS]);
  });
});

describe.each(LOOK_IDS)('the %s folder', id => {
  const code = all(id).filter(f => /\.(tsx?|css)$/.test(f));

  it('has what the switch needs', () => {
    expect(all(id)).toEqual(expect.arrayContaining(['look.ts', 'Home.tsx', 'Welcome.tsx', 'skin.css']));
  });
  it('keeps to itself: nothing from another look', () => {
    const others = LOOK_IDS.filter(o => o !== id).join('|');
    for (const f of code) expect(read(id, f), f).not.toMatch(new RegExp(`from ['"][^'"]*/(${others})/`));
  });
  it('styles nothing outside itself: every rule in skin.css starts with its own [data-look]', () => {
    const css = read(id, 'skin.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/@keyframes\s+([\w-]+)\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, (_, name: string) => {
      expect(name.startsWith(`${id}-`), `@keyframes ${name} should be called ${id}-…`).toBe(true);
      return '';
    });
    const selectors = [...css.matchAll(/([^{};]+)\{/g)].map(m => m[1].trim()).filter(s => !s.startsWith('@'));
    for (const list of selectors) for (const s of list.split(/,(?![^(]*\))/)) expect(s.trim()).toContain(`[data-look="${id}"]`);
  });
  it('loads nothing from another site, and every font has its licence', () => {
    for (const f of code) expect(read(id, f), f).not.toMatch(/url\(\s*['"]?(https?:)?\/\/|@import\s+url/);
    const css = read(id, 'skin.css');
    const licences = all(id).filter(f => /OFL-.*\.txt$/.test(f)).length;
    const families = new Set([...css.matchAll(/font-family: '([^']+)';\s*font-style/g)].map(m => m[1]));
    expect(licences).toBe(families.size);
    for (const [, file] of css.matchAll(/url\('\.\/(fonts\/[^']+)'\)/g)) expect(all(id)).toContain(file);
  });
});
