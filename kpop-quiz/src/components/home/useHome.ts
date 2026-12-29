// Everything a home page shows and does, without any looks. The classic grid
// (components/GameModeSelection.tsx) and every look (src/looks/<id>/Home.tsx) read this one model, so
// a new game, a reward rule or a fix reaches all of them at once.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store';
import type { GameState } from '../../store';
import { MASTERY, starsFor, totalStars } from '../../data/mastery';
import { DAILY_REWARD, challengeFor } from '../../utils/dailyChallenge';
import { getStreak, localDateKey } from '../../utils/dates';
import { gameOfTheWeek } from '../../utils/weeklyGame';
import { offerInstall, useInstallState } from '../../utils/appInstall';
import { petEmoji, stageOf } from '../../utils/petLogic';
import { playClick } from '../../utils/sounds';
import { featuredFor, pickSurpriseGame } from './homeLogic';
import { CATEGORIES, INSIDE, TILES } from './tiles';
import type { Category, Tile } from './tiles';

/** Where the page was when she opened a game, so Back brings her to the same place. */
let scrollAt = 0;
/** Where the page was when she opened a room (see openRoom). */
let pageAt = 0;

/** A tile with everything known about this player. */
export interface HomeGame extends Tile {
  best: number;
  /** 0–3, or null for tiles without stars. */
  stars: number | null;
  favourite: boolean;
  /** Game of the week: 2× XP and coins. */
  weekly: boolean;
}
export interface HomeSection { id: Category; /** With its emoji, as on the classic grid. */ title: string; /** Without the emoji. */ name: string; subtitle: string; games: HomeGame[] }

const plain = (title: string) => title.replace(/^\S+\s/, '');

export function useHome() {
  useLayoutEffect(() => { window.scrollTo(0, scrollAt); scrollAt = 0; }, []);
  const s = useGameStore();
  // Into a room: from its top. Back out: where she was.
  const lastRoom = useRef(s.homeRoom);
  useLayoutEffect(() => {
    if (lastRoom.current === s.homeRoom) return;
    lastRoom.current = s.homeRoom;
    window.scrollTo(0, s.homeRoom ? 0 : pageAt);
  }, [s.homeRoom]);
  const today = localDateKey();
  const install = useInstallState();
  const [askPin, setAskPin] = useState(false);
  const [splash, setSplash] = useState(false);

  const weeklyId = gameOfTheWeek(today);
  const weeklyInside = INSIDE.find(t => t.id === weeklyId)?.inside;
  const game = (t: Tile): HomeGame => {
    const key = t.scoreKey ?? t.id, best = s.highScores[key] ?? 0;
    return { ...t, best, stars: key in MASTERY ? starsFor(key, best) : null, favourite: s.favourites.includes(t.id), weekly: key === weeklyId || t.id === weeklyInside };
  };
  const tiles = TILES.filter(t => t.category !== 'teacher' || s.teacherOn);
  const byId = useMemo(() => new Map([...INSIDE, ...TILES].map(t => [t.id, t as Tile] as const)), []);
  const known = (ids: GameState[]) => ids.map(id => byId.get(id)).filter((t): t is Tile => !!t && (t.category !== 'teacher' || s.teacherOn)).map(game);

  const open = (id: GameState) => {
    playClick();
    scrollAt = window.scrollY;
    // "Jump back in" lists games only (not My Stuff screens or the Grown-ups corner).
    const tile = byId.get(id);
    if (tile && tile.category !== 'me') useGameStore.getState().noteOpened(id);
    s.setGameState(id);
  };

  const daily = challengeFor(today);
  const weeklyTile = [...tiles, ...INSIDE].find(t => (t.scoreKey ?? t.id) === weeklyId);
  const stars = totalStars(s.highScores);
  const pet = s.pet;

  return {
    name: s.userName || 'Player',
    /** The title and avatar she wears (Locker). */
    title: s.equipped.title ? `${s.equipped.avatar} ${s.equipped.title}` : '',
    coins: s.userCurrency,
    stars,
    streak: getStreak(s.datesPlayed).current,
    daily: { game: known([daily.screen])[0], label: daily.label, icon: daily.icon, done: s.dailyDoneDate === today, reward: DAILY_REWARD, open: () => open(daily.screen) },
    weekly: weeklyTile ? game(weeklyTile) : null,
    /** One showpiece game a day, large at the top of a look's page. */
    featured: known([featuredFor(today)])[0],
    recent: known(s.recent).slice(0, 4),
    favourites: known(s.favourites),
    sections: CATEGORIES.map((c): HomeSection => ({ id: c.id, title: c.title, name: plain(c.title), subtitle: c.subtitle, games: tiles.filter(t => t.category === c.id).map(game) })).filter(c => c.games.length > 0),
    pet: pet && {
      name: pet.name, species: pet.species, stage: stageOf(pet.growth), emoji: petEmoji(pet),
      line: pet.grewDate === today ? `${pet.name} grew today!` : s.datesPlayed.includes(today) ? `${pet.name} is ready to grow. Say hi!` : `Finish a game to help ${pet.name} grow`,
      /** Something to do for the pet right now. */
      waiting: pet.grewDate !== today && s.datesPlayed.includes(today),
    },
    open,
    /**
     * A look may show a section (Puzzles, Create…) as a room of its own instead of on the page. It is
     * still open when she comes back from a game, and Android's back gesture closes it — give the
     * room's Back button `data-back` and `onClick={home.closeRoom}`.
     */
    room: s.homeRoom as Category | null,
    openRoom: (id: Category) => { playClick(); pageAt = window.scrollY; s.setHomeRoom(id); },
    closeRoom: () => { playClick(); s.setHomeRoom(null); },
    surprise: () => {
      const pick = pickSurpriseGame(tiles.filter(t => t.category !== 'me').map(t => t.id), s.highScores, s.recent);
      if (pick) open(pick);
    },
    toggleFavourite: (id: GameState) => { playClick(); s.toggleFavourite(id); },
    leave: () => { s.setHomeRoom(null); s.setGameState('welcome'); },
    grownUps: () => open('parent_corner'),
    /** The installed app can be offered (the button opens the Grown-ups corner). */
    canInstall: offerInstall(install),
    updateReady: install.updateReady,
    update: () => { playClick(); location.reload(); },
    /** Teacher mode: null when no teacher is set up on this device. Needs <TeacherGate> on the page. */
    teacher: s.teacher && { name: s.teacher.name, on: s.teacherOn, press: () => { playClick(); if (s.teacherOn) s.setTeacherOn(false); else setAskPin(true); } },
    gate: { askPin, setAskPin, splash, setSplash },
  };
}
export type Home = ReturnType<typeof useHome>;
