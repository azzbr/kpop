import { useEffect, useState } from 'react';

/** True while the screen is wider than it is tall (an iPad on its side): games move their buttons next to the board. */
export function useWide(): boolean {
  const [wide, setWide] = useState(() => window.innerWidth > window.innerHeight);
  useEffect(() => {
    const look = () => setWide(window.innerWidth > window.innerHeight);
    window.addEventListener('resize', look);
    window.addEventListener('orientationchange', look);
    return () => { window.removeEventListener('resize', look); window.removeEventListener('orientationchange', look); };
  }, []);
  return wide;
}
