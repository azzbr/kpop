import { describe, it, expect } from 'vitest';
import fixture from './__fixtures__/save-v3.json';
import fixture4 from './__fixtures__/save-v4.json';
import fixture5 from './__fixtures__/save-v5.json';
import fixture6 from './__fixtures__/save-v6.json';
import fixture7 from './__fixtures__/save-v7.json';
import { migrateSave, partializeSave, useGameStore, SAVE_VERSION, DEFAULT_EQUIPPED, DEFAULT_PARENT } from './store';

// A real save captured from the v3 build (src/__fixtures__/save-v3.json).
describe('save migration v3 → v4', () => {
  it('keeps every v3 field and adds the v4 defaults', () => {
    expect(fixture.version).toBe(3);
    const before = structuredClone(fixture.state) as Record<string, unknown>;
    const after = migrateSave(structuredClone(fixture.state), fixture.version) as Record<string, unknown>;
    for (const [k, v] of Object.entries(before)) {
      if (k === 'equipped' || k === 'parent' || k === 'paperClash') continue;
      expect(after[k], k).toEqual(v);
    }
    expect(after.parent).toEqual({ ...DEFAULT_PARENT, ...(before.parent as object) });
    expect(after.equipped).toEqual({ ...DEFAULT_EQUIPPED, ...(before.equipped as object) });
    expect((after.equipped as { avatar: string }).avatar).toBe('🦊');
    expect(after.todCustom).toEqual([]);
    expect(after.pixelArt).toEqual([]);
    expect(after.agent).toEqual({ solvedIds: [], solved: 0 });
    expect(after.secretsFound).toEqual([]);
  });

  it('round-trips: the migrated save loads into the store with progress intact', () => {
    const migrated = migrateSave(structuredClone(fixture.state), 3);
    useGameStore.setState(migrated);
    const s = useGameStore.getState();
    expect(s.userName).toBe('Mia');
    expect(s.highScores.paper_clash).toBe(123);
    expect(s.inventory).toContain('rare_star');
    expect(s.myQuizzes).toHaveLength(1);
    expect(s.parent.breakMinutes).toBe(30);
  });

  it('never saves the current screen or secretReturn', () => {
    useGameStore.setState({ gameState: 'doodle_pad', secretReturn: 'welcome' });
    const saved = partializeSave(useGameStore.getState()) as Record<string, unknown>;
    expect(saved).not.toHaveProperty('secretReturn');
    expect(saved).not.toHaveProperty('gameState');
    for (const k of ['todCustom', 'pixelArt', 'agent', 'secretsFound', 'clubs', 'teacher', 'goldStars']) expect(saved).toHaveProperty(k);
    expect(saved).not.toHaveProperty('teacherOn');
    expect(SAVE_VERSION).toBe(8);
    expect(saved).toHaveProperty('favourites');
    expect(saved).toHaveProperty('recent');
    expect(saved).not.toHaveProperty('inGame');
  });

  it('openSecret / leaveSecret return to where the screen was opened from', () => {
    const s = useGameStore.getState();
    s.openSecret('sticker_board', 'welcome');
    expect(useGameStore.getState().gameState).toBe('sticker_board');
    useGameStore.getState().leaveSecret();
    expect(useGameStore.getState().gameState).toBe('welcome');
    useGameStore.getState().leaveSecret();
    expect(useGameStore.getState().gameState).toBe('secret_menu');
  });
});

// A real save captured from the v4 build (src/__fixtures__/save-v4.json).
describe('save migration v4 → v5', () => {
  it('keeps every v4 field', () => {
    expect(fixture4.version).toBe(4);
    const before = structuredClone(fixture4.state) as Record<string, unknown>;
    const after = migrateSave(structuredClone(fixture4.state), 4) as Record<string, unknown>;
    for (const [k, v] of Object.entries(before)) {
      if (k === 'paperClash') continue;   // gone in v8
      if (k === 'parent') expect(after.parent).toEqual({ ...(v as object), vibration: true });
      else expect(after[k], k).toEqual(v);
    }
  });

  it('loads with clubs, teacher and gold stars at their defaults', () => {
    useGameStore.setState({ clubs: [], teacher: null, goldStars: { lesson: '', inLesson: 0, total: 0 } });
    useGameStore.setState(migrateSave(structuredClone(fixture4.state), 4));
    const s = useGameStore.getState();
    expect(s.userName).toBe('Mia');
    expect(s.todCustom).toHaveLength(1);
    expect(s.clubs).toEqual([]);
    expect(s.teacher).toBeNull();
    expect(s.teacherOn).toBe(false);
  });

  it('clubs: newest first, no duplicates, at most 3', () => {
    useGameStore.setState({ clubs: [] });
    const s = useGameStore.getState();
    for (const code of ['A-1', 'B-2', 'C-3', 'A-1', 'D-4']) s.joinClub({ code, name: code, emoji: '🦊' });
    expect(useGameStore.getState().clubs.map(c => c.code)).toEqual(['D-4', 'A-1', 'C-3']);
    s.leaveClub('A-1');
    expect(useGameStore.getState().clubs.map(c => c.code)).toEqual(['D-4', 'C-3']);
  });

  it('gold stars pay at most 3 times per lesson', () => {
    useGameStore.setState({ goldStars: { lesson: '', inLesson: 0, total: 0 }, userCurrency: 0 });
    const s = useGameStore.getState();
    expect([1, 2, 3, 4].map(() => s.receiveGoldStar('L1'))).toEqual([true, true, true, false]);
    expect(useGameStore.getState().userCurrency).toBe(15);
    expect(s.receiveGoldStar('L2')).toBe(true);
    expect(useGameStore.getState().goldStars.total).toBe(4);
  });

  it('teacher mode needs a teacher and turns off when the teacher is removed', () => {
    const s = useGameStore.getState();
    s.setTeacher(null);
    s.setTeacherOn(true);
    expect(useGameStore.getState().teacherOn).toBe(false);
    s.setTeacher({ name: 'Ms Patel', pinHash: 'x' });
    s.setTeacherOn(true);
    expect(useGameStore.getState().teacherOn).toBe(true);
    s.setTeacher(null);
    expect(useGameStore.getState().teacherOn).toBe(false);
  });
});

// A real save captured from the v5 build (src/__fixtures__/save-v5.json).
describe('save migration v5 → v6', () => {
  it('keeps every v5 field and adds favourites, recent and parent.vibration', () => {
    expect(fixture5.version).toBe(5);
    const before = structuredClone(fixture5.state) as Record<string, unknown>;
    const after = migrateSave(structuredClone(fixture5.state), 5) as Record<string, unknown>;
    for (const [k, v] of Object.entries(before)) {
      if (k === 'parent' || k === 'paperClash') continue;
      expect(after[k], k).toEqual(v);
    }
    expect(after.parent).toEqual({ breakMinutes: 20, sfxVolume: 1, vibration: true });
    expect(after.favourites).toEqual([]);
    expect(after.recent).toEqual([]);
  });

  it('loads into the store with progress intact', () => {
    useGameStore.setState(migrateSave(structuredClone(fixture5.state), 5));
    const s = useGameStore.getState();
    expect(s.userName).toBe('Mia');
    expect(s.highScores.paper_clash).toBe(123);
    expect(s.favourites).toEqual([]);
    expect(s.inGame).toBe(false);
  });

  it('favourites toggle and recent keeps the newest 6', () => {
    useGameStore.setState({ favourites: [], recent: [] });
    const s = useGameStore.getState();
    s.toggleFavourite('snake_arena');
    s.toggleFavourite('game_2048');
    s.toggleFavourite('snake_arena');
    expect(useGameStore.getState().favourites).toEqual(['game_2048']);
    for (const id of ['paper_clash', 'game_2048', 'quiz_arena', 'paper_clash'] as const) s.noteOpened(id);
    expect(useGameStore.getState().recent).toEqual(['paper_clash', 'quiz_arena', 'game_2048']);
  });
});

// A real save captured from the v6 build (src/__fixtures__/save-v6.json), with favourites and
// recent games that have since left the arcade or moved inside another tile.
describe('save migration v6 → v7', () => {
  it('keeps every v6 field except the retired games in favourites and recent', () => {
    expect(fixture6.version).toBe(6);
    const before = structuredClone(fixture6.state) as Record<string, unknown>;
    expect(before.favourites).toContain('rocket_launch');
    expect(before.recent).toContain('battle_arena');
    const after = migrateSave(structuredClone(fixture6.state) as never, 6) as Record<string, unknown>;
    for (const [k, v] of Object.entries(before)) {
      if (['favourites', 'recent', 'paperClash'].includes(k)) continue;
      expect(after[k], k).toEqual(v);
    }
    // Games that only moved inside Quiz Arena or Duels stay.
    expect(after.favourites).toEqual(['paper_clash', 'real_or_fake', 'sparkle_match']);
    expect(after.recent).toEqual(['tug_of_war', 'snake_arena']);
  });
});

// Captured from the live v7 build, with Word Ladder and Crossword Mini opened and a favourite.
describe('save migration v7 → v8', () => {
  it('keeps everything, and frees the places of the games that left', () => {
    expect(fixture7.version).toBe(7);
    expect(fixture7.state.favourites).toContain('word_ladder');
    expect(fixture7.state.recent).toContain('crossword_mini');
    const after = migrateSave(structuredClone(fixture7.state) as never, 7) as Record<string, unknown>;
    expect(after.favourites).toEqual(['paper_clash', 'real_or_fake', 'sparkle_match']);
    expect(after.recent).toEqual(['snake_arena', 'tug_of_war']);
    expect(after).not.toHaveProperty('paperClash');
    for (const [k, v] of Object.entries(fixture7.state)) {
      if (!['favourites', 'recent', 'paperClash', 'equipped'].includes(k)) expect(after[k], k).toEqual(v);
    }
  });
});
