// The welcome screen's rules without any looks: the name box, and the secrets hidden in the title, the
// joystick and the name (data/secrets.ts). The classic screen (components/WelcomeScreen.tsx) and every
// look (src/looks/<id>/Welcome.tsx) use it, so all seven secrets work everywhere.
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store';
import { useSafeTimeout } from '../../utils/useSafeTimeout';
import { playClick, playUnlock } from '../../utils/sounds';
import { SECRETS } from '../../data/secrets';
import { invite, setInvite } from '../../online/invite';

const FUN_FACTS = [
  "🐙 An octopus has three hearts and blue blood!",
  "🍯 Honey never goes off — archaeologists found 3,000-year-old honey that was still edible!",
  "🦈 Sharks were around before trees existed!",
  "🍌 Bananas are berries, but strawberries aren't!",
  "🐌 Some snails can sleep for up to three years!",
  "⚡ A bolt of lightning is about five times hotter than the surface of the Sun!",
  "🦒 A giraffe's tongue can be around 50 cm long!",
  "🌕 You'd weigh about six times less on the Moon!",
  "🐝 Bees can recognise human faces!",
  "🧠 Your brain uses about 20% of your body's energy!",
]

const VISITS_KEY = 'funquest-welcome-visits';
export type Letter = 'F' | 'Q' | 'A';
const LETTER_SECRET: Record<Letter, string> = { F: 'f_board', Q: 'q_fact', A: 'a_club' };

/** "HUNTRX", "HUNTR/X", "huntr x"… */
const isHuntrxName = (raw: string) => raw.toUpperCase().replace(/[^A-Z]/g, '') === 'HUNTRX';

export function useWelcome() {
  const [inputName, setInputName] = useState(() => useGameStore.getState().userName);
  const [opening, setOpening] = useState<Letter | null>(null);
  const [factBubble, setFactBubble] = useState<string | null>(null);
  const [noteClicks, setNoteClicks] = useState(0);
  const tapsRef = useRef(0);
  const [djMode, setDjMode] = useState(false);
  const [secretToast, setSecretToast] = useState<string | null>(null);
  const [hint, setHint] = useState<Letter | null>(null);
  /** A friend's room she was asked into (?join=CODE, or the code box). */
  const [room, setRoom] = useState(invite);

  const { setUserName, setGameState, findSecret, openSecret } = useGameStore();
  const later = useSafeTimeout();
  const factTimer = useRef<number | undefined>(undefined);
  const djTimer = useRef<number | undefined>(undefined);

  // The name box shows the mode live; the mode only switches on when the name is submitted.
  const huntrxMode = isHuntrxName(inputName);

  const found = (id: string) => {
    if (!findSecret(id)) return;
    const n = useGameStore.getState().secretsFound.length;
    setSecretToast(`🔓 Secret found! (${n}/${SECRETS.length})`);
    later(() => setSecretToast(null), 2200);
  };

  // After a few visits, a little ✨ hints at a letter secret not found yet.
  useEffect(() => {
    let visits = 0;
    try { visits = Number(localStorage.getItem(VISITS_KEY) || 0) + 1; localStorage.setItem(VISITS_KEY, String(visits)); } catch { /* storage blocked */ }
    if (visits < 3) return;
    const id = window.setInterval(() => {
      const left = (Object.keys(LETTER_SECRET) as Letter[]).filter(l => !useGameStore.getState().secretsFound.includes(LETTER_SECRET[l]));
      if (!left.length) return;
      setHint(left[Math.floor(Math.random() * left.length)]);
      window.setTimeout(() => setHint(null), 2500);
    }, 20000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => () => { window.clearTimeout(factTimer.current); window.clearTimeout(djTimer.current); }, []);

  const handleSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const name = inputName.trim();
    if (!name) return;
    setUserName(name);
    if (huntrxMode) {
      found('huntrx');
      setGameState('huntrx_splash');
    } else {
      setGameState(room ? 'online_hub' : 'game_mode');
    }
  };
  const joinRoom = (code: string | null) => { setInvite(code); setRoom(code); };

  const tapQ = () => {
    playClick();
    found('q_fact');
    setFactBubble(FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)]);
    window.clearTimeout(factTimer.current);
    factTimer.current = window.setTimeout(() => setFactBubble(null), 4000);
  };

  const tapJoystick = () => {
    if (djMode) return;
    playClick();
    // Count taps in a ref: fast taps can come before React re-renders with the new count.
    const next = tapsRef.current + 1;
    tapsRef.current = next;
    setNoteClicks(next);
    if (next >= 5) {
      setDjMode(true);
      playUnlock();
      found('dj_mode');
      window.clearTimeout(djTimer.current);
      djTimer.current = window.setTimeout(() => { setDjMode(false); setNoteClicks(0); tapsRef.current = 0; }, 5000);
    }
  };

  const openLetter = (l: 'F' | 'A') => {
    if (opening) return;
    setOpening(l);
    playUnlock();
    found(LETTER_SECRET[l]);
    later(() => {
      if (l === 'A') setGameState('secret_menu');
      else openSecret('sticker_board', 'welcome');
    }, 600);
  };

  return {
    /** The name box. Put `submit` on the <form>, so the button is type="submit". */
    name: inputName, setName: setInputName, submit: handleSubmit,
    /** The room she goes to when she submits, instead of the home page. `joinRoom(null)` forgets it. */
    room, joinRoom,
    /** She typed HUNTR/X: the button becomes a way into a secret. */
    huntrx: huntrxMode,
    /** The F and A of "Fun Quest Arcade" open hidden rooms; `opening` is the one being opened (600 ms). */
    openLetter, opening,
    /** The Q shows a fun fact for 4 s. */
    tapQ, fact: factBubble,
    /** Five taps on the joystick (or the look's own mascot) = DJ mode for 5 s. `taps` is 0–5. */
    tapJoystick, taps: noteClicks, dj: djMode,
    /** After a few visits: the letter that should sparkle for a moment. */
    hint,
    /** "Secret found! (n/7)" for 2 s. */
    toast: secretToast,
    secretHQ: () => { playClick(); found('agent_hq'); openSecret('agent_hq', 'welcome'); },
  };
}
