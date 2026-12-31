import { describe, expect, it, vi } from 'vitest';
import { Pace, safely } from './pace';

describe('giving up on 3D', () => {
  it('gives up after five very slow pictures in a row', () => {
    const p = new Pace(), slow = [0.9, 2, 1.7, 0.6].map(t => p.hopeless(t));
    expect(slow).toEqual([false, false, false, false]);
    expect(p.hopeless(0.5)).toBe(true);
  });
  it('forgives a long picture now and then: an app switch, or the shaders getting ready', () => {
    const p = new Pace();
    for (let i = 0; i < 40; i++) { expect(p.hopeless(6)).toBe(false); expect(p.hopeless(0.7)).toBe(false); expect(p.hopeless(1 / 30)).toBe(false); }
  });
  it('hands over when the chip is taken away in the middle of a picture', () => {
    const lost = vi.fn(), said = vi.spyOn(console, 'error').mockImplementation(() => {}), chip = (gone: boolean) => ({ getContext: () => ({ isContextLost: () => gone }) }), breaks = () => { throw new TypeError('no shader'); };
    safely(chip(false), () => {}, lost); expect(lost).not.toHaveBeenCalled();
    safely(chip(true), breaks, lost); expect(lost).toHaveBeenCalledTimes(1); expect(said).not.toHaveBeenCalled();
    // A mistake of ours is not hidden.
    safely(chip(false), breaks, lost); expect(lost).toHaveBeenCalledTimes(2); expect(said).toHaveBeenCalledTimes(1);
    said.mockRestore();
  });
});
