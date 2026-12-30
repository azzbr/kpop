import { describe, expect, it } from 'vitest';
import { encode } from 'uqr';
import { asCode, joinLink } from './invite';
import { CODE_CHARS } from './useRoom';

describe('joining with a link', () => {
  it('knows a room code, however it was typed', () => {
    expect(asCode('KATS')).toBe('KATS');
    expect(asCode(' kats ')).toBe('KATS');
    for (const c of CODE_CHARS) expect(asCode(c.repeat(4)), c).toBe(c.repeat(4));
  });
  it('takes nothing else out of an address', () => {
    for (const bad of [null, undefined, '', 'KAT', 'KATSS', 'K1TS', 'KIOS', '<b>x', 'ÄÄÄÄ', 'KA TS', '../x']) expect(asCode(bad), String(bad)).toBeNull();
  });
  it('puts only the four letters in the link, and the link fits a small square', () => {
    expect(joinLink('KATS', 'https://example.com')).toBe('https://example.com/?join=KATS');
    expect(encode(joinLink('KATS', 'https://layalkp.netlify.app'), { ecc: 'M' }).version).toBeLessThanOrEqual(4);
  });
});
