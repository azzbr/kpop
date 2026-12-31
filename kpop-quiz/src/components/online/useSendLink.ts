import { useState } from 'react';
import { joinLink } from '../../online/invite';
import { playClick, playPop } from '../../utils/sounds';
import { useSafeTimeout } from '../../utils/useSafeTimeout';

/** Sends the link to a room with the device's own share sheet, or copies it. `said` = what to show on the button for a moment. */
export function useSendLink(code: string) {
  const link = joinLink(code), [said, setSaid] = useState(''), later = useSafeTimeout();
  const send = async () => {
    playClick();
    try {
      if (navigator.share) { await navigator.share({ title: 'Fun Quest Arcade', text: `Come and play! Room ${code}`, url: link }); return; }
      await navigator.clipboard.writeText(link); playPop(); setSaid('✅ Copied! Send it to a friend');
    } catch (e) { if ((e as Error).name === 'AbortError') return; setSaid(link.replace(/^https?:\/\//, '')); }
    later(() => setSaid(''), 6000);
  };
  return { link, said, send };
}
