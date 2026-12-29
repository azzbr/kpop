import React, { Suspense, lazy, useState, useEffect } from 'react';
// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('./ui/OnlineCount'));
import { motion, AnimatePresence } from 'framer-motion';
import PlayerLevelBadge from './PlayerLevelBadge';
import { playClick, playWin } from '../utils/sounds';
import ConfettiBurst from './ConfettiBurst';
import EventBanner from './events/EventBanner';
import GameTile, { RecentCard } from './home/GameTile';
import TeacherGate from './home/TeacherGate';
import TodayStrip from './home/TodayStrip';
import WeeklyCard from './home/WeeklyCard';
import { useHome } from './home/useHome';
import type { HomeGame } from './home/useHome';

// The classic game grid. What it shows comes from home/useHome.ts, shared with the looks in src/looks/.
const GameModeSelection: React.FC = () => {
  const home = useHome();
  const { daily, weekly, teacher, open } = home;
  const [discoMode, setDiscoMode] = useState(false);
  const [discoTaps, setDiscoTaps] = useState(0);

  const handleTitleClick = () => {
    const next = discoTaps + 1;
    setDiscoTaps(next);
    playClick();
    if (next >= 5) {
      setDiscoMode(true);
      setDiscoTaps(0);
      playWin();
    }
  };

  useEffect(() => {
    if (discoTaps > 0 && discoTaps < 5) {
      const t = setTimeout(() => setDiscoTaps(0), 2000);
      return () => clearTimeout(t);
    }
  }, [discoTaps]);

  useEffect(() => {
    if (!discoMode) return;
    const t = setTimeout(() => setDiscoMode(false), 6000);
    return () => clearTimeout(t);
  }, [discoMode]);

  const renderTile = (tile: HomeGame, delay = 0) => (
    <GameTile
      key={tile.id}
      tile={tile}
      best={tile.best}
      fav={tile.favourite}
      weekly={tile.weekly}
      delay={delay}
      onOpen={() => open(tile.id)}
      onToggleFav={() => home.toggleFavourite(tile.id)}
    />
  );

  let tileIndex = 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      data-testid="home"
      className="arcade-bg event-moon min-h-screen-d px-4 pt-6 text-white"
      style={discoMode ? { animation: 'discoSpin 0.8s linear infinite' } : {}}
    >
      {discoMode && <ConfettiBurst count={80} durationMs={4000} />}

      <div className="max-w-5xl mx-auto">
        <AnimatePresence>
          {discoMode && (
            <motion.div
              initial={{ opacity: 0, y: -30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-white px-8 py-3 rounded-full font-fredoka text-2xl shadow-2xl"
            >
              🪩 DISCO MODE! 🪩
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-center mb-4">
          <h1
            className="text-3xl md:text-5xl font-fredoka text-white mb-1 cursor-pointer select-none drop-shadow-[0_0_12px_rgba(168,85,247,0.7)]"
            onClick={handleTitleClick}
          >
            Hey, {home.name}! 🎮
          </h1>
          {home.title && <p className="font-fredoka text-lg text-yellow-300">{home.title}</p>}
          <p className="text-lg md:text-xl font-nunito text-violet-200">Pick a game.</p>
          <div className="min-h-[44px] pt-2"><Suspense fallback={null}><OnlineCount /></Suspense></div>
        </div>

        <PlayerLevelBadge />

        <TodayStrip onOpen={open} />

        <div className="max-w-xl mx-auto mt-4"><EventBanner /></div>

        {home.updateReady && (
          <button onClick={home.update}
            className="w-full max-w-xl mx-auto mt-4 flex items-center gap-3 rounded-2xl p-3 text-left bg-sky-500/25 border-2 border-sky-300 min-h-[56px]">
            <span className="text-3xl">✨</span>
            <span className="flex-1 font-fredoka text-lg">New things have arrived! Tap to update.</span>
          </button>
        )}

        <div className={`mx-auto mt-4 grid gap-3 ${weekly ? 'max-w-4xl md:grid-cols-2' : 'max-w-xl'}`}>
        <motion.button
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.98 }}
          onClick={daily.open}
          data-testid="home-daily"
          className={`w-full flex items-center gap-4 rounded-2xl p-4 text-left border-2 min-h-[72px] ${
            daily.done ? 'bg-green-600/30 border-green-400' : 'bg-gradient-to-r from-amber-500/30 to-fuchsia-500/30 border-amber-300'
          }`}
        >
          <span className="text-4xl">{daily.done ? '✅' : daily.icon}</span>
          <span className="flex-1">
            <span className="block font-fredoka text-sm uppercase tracking-wider text-amber-200">🎯 Daily challenge</span>
            <span className="block font-fredoka text-xl">{daily.label}</span>
            <span className="block font-nunito text-sm text-violet-200">
              {daily.done ? 'Done for today — come back tomorrow!' : `Reward: +${daily.reward.coins} 🪙 · +${daily.reward.xp} XP`}
            </span>
          </span>
          {!daily.done && <span className="font-fredoka text-lg">Go ▶</span>}
        </motion.button>
        {weekly && <WeeklyCard tile={weekly} onOpen={() => open(weekly.id)} />}
        </div>

        <div className="flex justify-center my-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={home.surprise}
            data-testid="home-surprise"
            className="bg-gradient-to-r from-fuchsia-500 via-pink-500 to-orange-400 text-white font-fredoka text-xl px-8 py-4 rounded-full shadow-xl min-h-[56px]"
          >
            🎲 Surprise Me!
          </motion.button>
        </div>

        {home.recent.length > 0 && (
          <section aria-label="Jump back in" className="mb-8">
            <h2 className="font-fredoka text-2xl text-white mb-3 px-1">▶ Jump back in</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {home.recent.map(t => (
                <RecentCard key={t.id} tile={t} best={t.best} onOpen={() => open(t.id)} />
              ))}
            </div>
          </section>
        )}

        {home.favourites.length > 0 ? (
          <section aria-label="My favourites" className="mb-8">
            <h2 className="font-fredoka text-2xl text-white mb-3 px-1">⭐ My favourites</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {home.favourites.map(t => renderTile(t))}
            </div>
          </section>
        ) : (
          <p className="text-center font-nunito text-base text-violet-200 -mt-2 mb-6">Tap ☆ on a game to keep it at the top.</p>
        )}

        {home.sections.map(cat => (
          <section key={cat.id} aria-label={cat.title} className="mb-8">
            <div className="flex items-baseline gap-3 mb-3 px-1">
              <h2 className="font-fredoka text-2xl text-white">{cat.title}</h2>
              <span className="font-nunito text-violet-300 text-base">{cat.subtitle}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {cat.games.map(tile => renderTile(tile, Math.min(tileIndex++ * 0.03, 0.3)))}
            </div>
          </section>
        ))}

        <div className="flex flex-wrap justify-center gap-3 mt-4">
          <button onClick={home.leave} className="btn-kid-secondary font-fredoka text-lg">
            ← Back to Welcome
          </button>
          <button onClick={home.grownUps} className="min-h-[48px] px-5 rounded-full bg-white/10 font-fredoka text-base text-violet-200">
            👪 Grown-ups
          </button>
          {home.canInstall && (
            <button onClick={home.grownUps} className="min-h-[48px] px-5 rounded-full bg-white/10 font-fredoka text-base text-violet-200">
              📲 Get the app
            </button>
          )}
          {teacher && (
            <button onClick={teacher.press}
              className={`min-h-[48px] px-5 rounded-full font-fredoka text-base ${teacher.on ? 'bg-amber-400 text-stone-900' : 'bg-white/10 text-violet-200'}`}>
              {teacher.on ? '🍎 End lesson' : '🍎 Teacher'}
            </button>
          )}
        </div>
        <TeacherGate home={home} />
      </div>
    </motion.div>
  );
};

export default GameModeSelection;
