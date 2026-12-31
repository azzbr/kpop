// The ways into a room, in the lobby: the letters, a square to scan with the camera, and a link to send.
import { useMemo } from 'react';
import { encode } from 'uqr';
import { useSendLink } from './useSendLink';

/** The square, drawn as one path. */
export function Square({ text }: { text: string }) {
  const { path, size } = useMemo(() => { const q = encode(text, { ecc: 'M', border: 2 }); let d = ''; q.data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; })); return { path: d, size: q.size }; }, [text]);
  return <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Scan this with a camera to join" className="block w-full h-full" shapeRendering="crispEdges" data-testid="join-square" data-link={text}><rect width={size} height={size} fill="#fff" /><path d={path} fill="#10233f" /></svg>;
}
export default function InviteCard({ code, clubs, locked }: { code: string; clubs: boolean; locked: boolean }) {
  const { link, said, send } = useSendLink(code);
  return (
    <div className="arena-invite flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-center">
      <div className="min-w-0">
        <div className="font-nunito text-lg text-teal-200 mb-1">{clubs ? 'Club friends can ask to join, or share the code:' : 'Friends type this code on the first screen:'}</div>
        <div className="font-fredoka font-bold text-5xl md:text-7xl tracking-[0.35em] text-amber-300 select-all">{code}</div>
        {!locked && <button type="button" onClick={send} className="mt-3 min-h-[48px] px-5 rounded-full bg-amber-400 text-stone-900 font-fredoka text-lg">{said || '🔗 Send a link'}</button>}
      </div>
      {!locked && (
        <figure className="shrink-0">
          <div className="w-40 h-40 rounded-3xl bg-white p-2 shadow-xl mx-auto"><Square text={link} /></div>
          <figcaption className="font-nunito text-base text-teal-200 mt-2">📷 Scan it with a camera</figcaption>
        </figure>
      )}
    </div>
  );
}
