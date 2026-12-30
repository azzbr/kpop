import React, { Suspense, lazy } from 'react';
// The live count loads separately (it brings the realtime client).
const OnlineCount = lazy(() => import('./ui/OnlineCount'));
import { motion, AnimatePresence } from 'framer-motion';
import ConfettiBurst from './ConfettiBurst';
import { useWelcome } from './home/useWelcome';
import type { Letter } from './home/useWelcome';

const WelcomeScreen: React.FC = () => {
  const {
    name: inputName, setName: setInputName, submit: handleSubmit, huntrx: huntrxMode, openLetter, opening, tapQ,
    fact: factBubble, tapJoystick, taps: noteClicks, dj: djMode, hint, toast: secretToast, secretHQ, room,
  } = useWelcome();

  const letterBtn = (l: Letter, onTap: () => void, label: string) => (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onTap}
      whileTap={{ scale: 0.85 }}
      animate={opening === l ? { scale: [1, 1.3, 1], rotate: [0, 8, -8, 0], color: ['#ffffff', '#ff00ff', '#00ffff', '#ffffff'] } : {}}
      transition={{ duration: 0.5 }}
      className="relative inline-flex items-center justify-center min-w-[48px] min-h-[48px] select-none align-baseline"
      style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
    >
      {l}
      <AnimatePresence>
        {hint === l && (
          <motion.span initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: [1, 1.4, 1] }} exit={{ opacity: 0 }}
            transition={{ duration: 1.2, repeat: 1 }} className="absolute -top-2 -right-3 text-2xl pointer-events-none" aria-hidden>✨</motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={
        djMode
        ? { scale: [1, 1.02, 0.98, 1.02, 1], filter: ['hue-rotate(0deg)', 'hue-rotate(60deg)', 'hue-rotate(180deg)', 'hue-rotate(300deg)', 'hue-rotate(360deg)'] }
        : huntrxMode
        ? { scale: [1, 1.04, 1, 1.04, 1] }
        : opening === 'F'
        ? { scale: [1, 1.4, 12], opacity: [1, 0.8, 0] }
        : { opacity: 1, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: djMode ? 5 : opening === 'F' ? 0.6 : 0.5, repeat: djMode ? Infinity : 0 }}
      className="flex flex-col items-center justify-center min-h-screen-d px-4 text-center arcade-bg event-moon text-white"
    >
      {huntrxMode && <ConfettiBurst count={50} durationMs={3000} />}

      <AnimatePresence>
        {secretToast && (
          <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} role="status"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-full bg-yellow-300 text-violet-900 font-fredoka text-xl px-6 py-3 shadow-xl">
            {secretToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fact bubble — easter egg 2 */}
      <AnimatePresence>
        {factBubble && (
          <motion.div
            key={factBubble}
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 bg-purple-600 text-white font-fredoka text-lg rounded-2xl px-6 py-3 shadow-2xl max-w-xs z-50 text-center"
          >
            {factBubble}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ scale: 0.8, rotate: -5 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.2, duration: 0.5, type: "spring", stiffness: 200 }}
          className="mb-6"
        >
          <motion.button
            type="button"
            onClick={tapJoystick}
            whileTap={{ scale: 0.85 }}
            aria-label="Joystick"
            className="text-6xl md:text-8xl select-none inline-block min-w-[48px] min-h-[48px]"
            style={{ touchAction: 'manipulation' }}
          >
            {djMode ? '🎧' : '🕹️'}
          </motion.button>
          {noteClicks > 0 && noteClicks < 5 && (
            <div className="text-violet-300 text-sm font-fredoka mt-1">{5 - noteClicks} more…</div>
          )}
          {djMode && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-pink-500 font-fredoka font-bold text-xl mt-1">
              🎧 DJ MODE ACTIVATED! 🎧
            </motion.div>
          )}
        </motion.div>

        <motion.h1
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-5xl md:text-7xl font-fredoka font-bold text-white mb-4 drop-shadow-[0_0_18px_rgba(217,70,239,0.8)] select-none"
        >
          {letterBtn('F', () => openLetter('F'), 'F')}
          <span>un </span>
          {letterBtn('Q', tapQ, 'Q')}
          <span>uest </span>
          {letterBtn('A', () => openLetter('A'), 'A')}
          <span>rcade</span>
        </motion.h1>

        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-2xl md:text-3xl font-fredoka font-semibold text-fuchsia-300 mb-6"
        >
          Games, puzzles &amp; party chaos 🕹️
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="text-lg md:text-xl text-violet-200 mb-8 max-w-lg mx-auto leading-relaxed font-nunito"
        >
          Arcade battles, brain-busting puzzles and silly party games. Beat your high scores and level up! 🏆
        </motion.p>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <div className="max-w-md mx-auto">
            <label
              htmlFor="player-name"
              className={`block text-lg font-bold mb-3 font-fredoka ${huntrxMode ? 'text-yellow-300' : 'text-violet-100'}`}
            >
              {huntrxMode ? '🌟 SUPERSTAR MODE UNLOCKED! 🌟' : "What's your player name? 🎮"}
            </label>
            <input
              id="player-name"
              type="text"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              placeholder="Enter your awesome name..."
              className={`w-full px-6 py-4 bg-white border-3 rounded-full text-gray-800 placeholder-purple-400 focus:outline-none focus:ring-4 transition-all duration-300 text-lg font-nunito shadow-lg ${
                huntrxMode
                  ? 'border-yellow-400 focus:border-yellow-500 focus:ring-yellow-200 text-yellow-600 font-bold'
                  : 'border-purple-300 focus:border-pink-400 focus:ring-pink-200'
              }`}
              required
            />
            <AnimatePresence>
              {huntrxMode && (
                <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="text-yellow-600 font-fredoka font-bold text-center mt-2">
                  ✨ Tap the button to unlock the HUNTR/X secret! ✨
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileHover={{ scale: 1.1, rotate: [0, -2, 2, 0] }}
            whileTap={{ scale: 0.9 }}
            type="submit"
            disabled={!inputName.trim()}
            className={`font-fredoka text-xl font-bold px-10 py-4 rounded-full shadow-xl transition-all duration-300 ${
              !inputName.trim()
                ? 'opacity-50 cursor-not-allowed bg-gray-300 text-gray-500'
                : huntrxMode
                ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white ring-4 ring-yellow-300 hover:from-yellow-500 hover:to-orange-500'
                : 'btn-kid'
            }`}
          >
            {huntrxMode ? '⭐ Enter Superstar Mode!' : room ? `Join room ${room}! 🚀` : 'Let\'s Play! 🚀'}
          </motion.button>
        </motion.form>

        {/* Secret Agent HQ Navigation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9, duration: 0.4 }}
          className="mt-8"
        >
          <button
            onClick={secretHQ}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-full bg-white/10 text-violet-200 font-fredoka text-lg"
          >
            <span className="text-lg">🕵️‍♀️</span>
            <span>Secret HQ</span>
          </button>
          <div className="mt-4 min-h-[36px]"><Suspense fallback={null}><OnlineCount /></Suspense></div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default WelcomeScreen;
