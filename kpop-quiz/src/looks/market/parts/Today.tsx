// Today on the street: the chalkboard with the day's challenge, the stall of the week, and a surprise.
import type { Home } from '../../../components/home/useHome';
import Picture from '../art/Picture';
import { ANY_CHALK, CHALK } from '../art/chalk';
import { DiceIcon, TickIcon } from '../art/icons';

export function Chalkboard({ home }: { home: Home }) {
  const { daily } = home;
  return (
    <button type="button" className={`nm-chalk ${daily.done ? 'nm-chalk-done' : ''}`} data-testid="home-daily" onClick={daily.open}>
      <span className="nm-chalk-head">Today’s challenge</span>
      <span className="nm-chalk-text">{daily.label}</span>
      <svg aria-hidden viewBox="0 -8 100 68" className="nm-chalk-art" dangerouslySetInnerHTML={{ __html: (daily.game && CHALK[daily.game.id]) ?? ANY_CHALK }} />
      {daily.done
        ? <span className="nm-chalk-foot"><TickIcon />Done! Come back tomorrow</span>
        : <span className="nm-chalk-foot nm-chalk-win">Win {daily.reward.coins} coins and {daily.reward.xp} XP</span>}
      <svg aria-hidden viewBox="0 0 74 30" className="nm-chalk-bits"><path d="M4 24h26M38 22l20-5" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><path d="M12 24h10" stroke="#ff9fc9" strokeWidth="6" strokeLinecap="round" /></svg>
    </button>
  );
}

export function WeekStall({ home }: { home: Home }) {
  const { weekly } = home;
  if (!weekly) return null;
  return (
    <button type="button" className="nm-week" data-testid="weekly-card" onClick={() => home.open(weekly.id)}>
      <span className="nm-week-pic"><Picture id={weekly.id} /></span>
      <span className="nm-week-text"><small>Stall of the week</small><strong>{weekly.title}</strong>Double XP and coins until Sunday</span>
    </button>
  );
}

export function Surprise({ home }: { home: Home }) {
  return <button type="button" className="nm-surprise" data-testid="home-surprise" onClick={home.surprise}><DiceIcon /><span>Surprise me</span></button>;
}
