// The few signs on the page, drawn here in one line width.
import type { ReactNode } from 'react';

export const S = ({ children, fill }: { children: ReactNode; fill?: boolean }) => <svg className="isl-icon" viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{children}</svg>;
export const Star = ({ off }: { off?: boolean }) => <span className={`isl-star ${off ? 'is-off' : ''}`}><S fill={!off}><path d="M12 3l2.8 5.9 6.2.8-4.6 4.3 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.7l6.2-.8z" /></S></span>;
export const Coin = () => <span className="isl-gold"><S><circle cx="12" cy="12" r="9" /><path d="M12 7.5v9M9.5 9.5h4a1.8 1.8 0 0 1 0 3.6h-3a1.8 1.8 0 0 0 0 3.4h4.2" /></S></span>;
export const Flame = () => <span className="isl-gold"><S fill><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z" /></S></span>;
export const Heart = ({ on }: { on?: boolean }) => <span className={`isl-love ${on ? 'is-on' : ''}`}><S fill={on}><path d="M12 20S3.5 14.8 3.5 8.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 1.9C20.5 14.8 12 20 12 20z" /></S></span>;
export const Back = () => <S><path d="M15 4.5 7.5 12l7.5 7.5" strokeWidth="2.8" /></S>;
export const Find = () => <S><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></S>;
export const Dice = () => <S><rect x="3.5" y="3.5" width="17" height="17" rx="3.5" /><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" strokeWidth="2.8" /></S>;
export const Friends = () => <S><circle cx="8.5" cy="8.2" r="3.2" /><path d="M2.5 19.5c.4-3.6 2.8-5.6 6-5.6s5.6 2 6 5.6M16 6a2.7 2.7 0 1 1 0 5.4M17.5 14c2.4.4 3.8 2.2 4 5" /></S>;
export const Play = () => <S fill><path d="M7 4.5v15l12.5-7.5z" /></S>;
export const Shirt = () => <S><path d="M8 3.5L3 6.5l1.8 4L7 9.7V20h10V9.7l2.2.8L21 6.5l-5-3a4 4 0 0 1-8 0z" /></S>;
export const Target = () => <S><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12h.01" strokeWidth="2.8" /></S>;
export const Bolt = () => <S fill><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" /></S>;
export const Hat = () => <S><path d="M7 12l1.4-6c.3-1.2 1.3-1.7 2.4-1.2l1.2.5 1.2-.5c1.1-.5 2.1 0 2.4 1.2L17 12M2.5 12.5h19" /><circle cx="7.5" cy="17.5" r="2.8" /><circle cx="16.5" cy="17.5" r="2.8" /><path d="M10.3 17.5h3.4" /></S>;
export const Snow = () => <S><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M9.8 4 12 6.2 14.2 4M9.8 20l2.2-2.2 2.2 2.2" /></S>;
export const Grown = () => <S><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" /></S>;
export const Check = () => <S><path d="M4.5 12.5l5 5 10-11" strokeWidth="2.8" /></S>;
/** The joystick of the arcade: five taps, and something happens. */
export const Stick = () => <svg viewBox="0 0 60 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><path d="M8 46h44l4 12H4z" fill="var(--panel)" /><ellipse cx="30" cy="46" rx="9" ry="2.5" /><g className="isl-stick"><path d="M30 45V25" strokeWidth="5" /><circle cx="30" cy="16" r="10" fill="var(--go1)" stroke="none" /><path d="M24 13a7.5 7.5 0 0 1 5-4" stroke="#fff" opacity=".9" /></g></svg>;
// The signs of Party Square (the lobby of Friends Arena).
export const Crown = () => <S fill><path d="M4 18.5h16l1.5-11-5.3 4L12 4.5l-4.2 7-5.3-4z" /></S>;
export const Lock = ({ open }: { open?: boolean }) => <S><rect x="4.5" y="10.5" width="15" height="10" rx="1.5" /><path d={open ? 'M8 10.5V7a4 4 0 0 1 7.6-1.7' : 'M8 10.5V7a4 4 0 0 1 8 0v3.5'} /><path d="M12 14.5v2.5" /></S>;
export const Send = () => <S><path d="M21 3 3 10.5l7 3 3 7.5zM10 13.5 21 3" /></S>;
export const Grow = () => <S><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></S>;
export const Door = () => <S><path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4" /></S>;
export const Plus = () => <S><path d="M12 5v14M5 12h14" strokeWidth="2.8" /></S>;
export const Key = () => <S><circle cx="8" cy="8.5" r="4.5" /><path d="M11.2 11.7 20 20.5M16.5 17l3-3" /></S>;
export const Hand = () => <S><path d="M7.5 12.5V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11 6a1.5 1.5 0 0 1 3 0v8c0 4-2.3 7-5.8 7-3 0-4.3-1.5-5.7-4.2L3 13.5c-.6-1.6 1.4-2.6 2.4-1.2z" /></S>;
export const Cup = () => <S><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.3 5 3.7 5M17 6h3.5c0 3-1.3 5-3.7 5M12 15v4M8 20h8" /></S>;
export const Pencil = () => <S><path d="M15.5 4.5 19.5 8.5 8 20l-4.5.5L4 16z" /></S>;
export const Wave = () => <S><path d="M4 9.5a11 11 0 0 1 16 0M7 13a6.8 6.8 0 0 1 10 0M10 16.3a2.9 2.9 0 0 1 4 0M12 19.5h.01" /></S>;
