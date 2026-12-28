// The Rush Runner tile (screen kpop_rush): the 3D city, or the classic side-on runner with its
// City and Dino Valley worlds. The choice is remembered; a device that can't draw 3D gets the classic.
import { Suspense, lazy, useState } from 'react';
import { canDraw3D } from './rush/canDraw3D';

const City = lazy(() => import('./RushRunner3D'));
const Classic = lazy(() => import('../KPopRushGame'));
const STYLE_KEY = 'rush_style';
type Style = '3d' | 'classic';

const saved = (): Style => { try { return localStorage.getItem(STYLE_KEY) === 'classic' ? 'classic' : '3d'; } catch { return '3d'; } };

export default function RushRunner() {
  const [can3D, setCan3D] = useState(canDraw3D);
  const [style, setStyle] = useState<Style>(saved);
  const pick = (s: Style) => {
    try { localStorage.setItem(STYLE_KEY, s); } catch { /* private mode */ }
    setStyle(s);
  };
  return (
    <Suspense fallback={<div className="arcade-bg fixed inset-0" />}>
      {can3D && style === '3d'
        ? <City onClassic={why => { if (why === 'broken') setCan3D(false); else pick('classic'); }} />
        : <Classic onCity={can3D ? () => pick('3d') : undefined} />}
    </Suspense>
  );
}
