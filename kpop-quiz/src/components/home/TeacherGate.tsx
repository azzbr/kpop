// The teacher's PIN and the splash after it. Every home page puts this at its end.
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '../../store';
import { checkPin } from '../../utils/pin';
import { playClick } from '../../utils/sounds';
import TeacherSplash from '../TeacherSplash';
import PinPad from '../ui/PinPad';
import type { Home } from './useHome';

export default function TeacherGate({ home }: { home: Home }) {
  const teacher = useGameStore(s => s.teacher), setTeacherOn = useGameStore(s => s.setTeacherOn);
  const { askPin, setAskPin, splash, setSplash } = home.gate;
  return (
    <AnimatePresence>
      {askPin && teacher && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 text-white">
          <div className="rounded-3xl bg-indigo-950 border-2 border-amber-400 p-6 w-full max-w-sm">
            <PinPad label={`🍎 ${teacher.name}, enter your PIN`} onSubmit={async (pin) => {
              if (!(await checkPin(pin, teacher.pinHash))) return false;
              setAskPin(false); setTeacherOn(true); setSplash(true);
              return true;
            }} />
            <button onClick={() => { playClick(); setAskPin(false); }} className="mt-3 w-full min-h-[48px] rounded-full bg-white/10 font-fredoka text-lg">Cancel</button>
          </div>
        </motion.div>
      )}
      {splash && teacher && <TeacherSplash key="splash" name={teacher.name} onDone={() => setSplash(false)} />}
    </AnimatePresence>
  );
}
