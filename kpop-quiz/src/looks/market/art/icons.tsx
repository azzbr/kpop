// The small signs of the market: coins, stars, hearts, flames… drawn, never emoji.
import type { ReactNode } from 'react';

const Icon = ({ size = 26, box = '0 0 30 30', children }: { size?: number; box?: string; children: ReactNode }) => (
  <svg aria-hidden width={size} height={size} viewBox={box} className="nm-icon">{children}</svg>
);
const STAR = 'M15 2l4 8.500 9 1-6.700 6.200 1.900 9.100L15 22.200 6.800 26.800l1.900-9.100L2 11.500l9-1z';

export const CoinIcon = () => <Icon><circle cx="15" cy="15" r="13" fill="#ffc56b" /><circle cx="15" cy="15" r="8.500" fill="#e8912c" /><path d="M11 12q2-3 6-3" stroke="#ffe9bd" strokeWidth="2.500" strokeLinecap="round" fill="none" /></Icon>;
export const StarIcon = ({ size = 26, on = true }: { size?: number; on?: boolean }) => (
  <Icon size={size}><path d={STAR} fill={on ? '#ffc56b' : 'none'} stroke={on ? '#ffc56b' : '#8a86c9'} strokeWidth="2.400" strokeLinejoin="round" /></Icon>
);
export const FlameIcon = () => <Icon size={24}><path d="M16 1q1 6 6 10t4 10q-2 8-11 8T4 20q0-6 5-10 0 4 3 5-1-8 4-14z" fill="#ff8a3c" /><path d="M15 14q5 4 5 8t-5 5-5-5 5-8z" fill="#ffe2a0" /></Icon>;
export const HeartIcon = ({ on }: { on: boolean }) => (
  <Icon size={28}><path d="M15 26Q1 17 3 9q3-7 9-4 2 1 3 3 1-2 3-3 6-3 9 4 2 8-12 17z" fill={on ? '#ff6b81' : 'rgba(11,12,43,.35)'} stroke={on ? '#ffd0d8' : '#d8d2ff'} strokeWidth="2.400" strokeLinejoin="round" /></Icon>
);
export const DiceIcon = () => <Icon size={44} box="0 0 44 44"><g transform="rotate(-10 22 22)"><rect x="6" y="6" width="32" height="32" rx="8" fill="#fff1cf" stroke="#3a1840" strokeWidth="3" /><g fill="#e5484d"><circle cx="15" cy="15" r="3.600" /><circle cx="29" cy="15" r="3.600" /><circle cx="22" cy="22" r="3.600" /><circle cx="15" cy="29" r="3.600" /><circle cx="29" cy="29" r="3.600" /></g></g></Icon>;
export const CrownIcon = ({ size = 28 }: { size?: number }) => <Icon size={size}><path d="M3 24V9l6.500 6L15 5l5.500 10L27 9v15z" fill="#ffc56b" stroke="#8a4a12" strokeWidth="2.400" strokeLinejoin="round" /><circle cx="15" cy="19" r="2.400" fill="#e5484d" /></Icon>;
export const TickIcon = () => <Icon size={30}><circle cx="15" cy="15" r="13" fill="#3ccb9c" /><path d="M8.500 15.500l4.500 4.500 9-10" stroke="#06281d" strokeWidth="3.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Icon>;
export const GrownUpsIcon = () => <Icon><circle cx="10" cy="8" r="5" fill="#ffc56b" /><path d="M2 27q0-13 8-13t8 13z" fill="#ffc56b" /><circle cx="22" cy="14" r="4" fill="#ff8cc3" /><path d="M16 27q0-8 6-8t6 8z" fill="#ff8cc3" /></Icon>;
export const DoorIcon = () => <Icon><path d="M6 28V5l14-3v26z" fill="#a8683a" /><path d="M20 5h5v23h-5z" fill="#ffe2a0" /><circle cx="16" cy="16" r="1.800" fill="#ffe2a0" /></Icon>;
export const AppIcon = () => <Icon><rect x="6" y="2" width="18" height="26" rx="4" fill="#5fe0b5" /><rect x="9" y="6" width="12" height="16" rx="1.500" fill="#0b0c2b" /><path d="M15 8v9M11 14l4 4 4-4" stroke="#ffe2a0" strokeWidth="2.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Icon>;
export const AppleIcon = () => <Icon><path d="M15 9q-4-3-8 0-6 6-1 14 4 6 9 3 5 3 9-3 5-8-1-14-4-3-8 0z" fill="#ff6b5e" /><path d="M15 9q0-5 4-7" stroke="#a8683a" strokeWidth="2.600" fill="none" strokeLinecap="round" /><path d="M16 6q4-5 9-3-2 5-9 3z" fill="#8bd36f" /></Icon>;
export const GiftIcon = () => <Icon size={34}><rect x="3" y="12" width="24" height="16" rx="2" fill="#5fe0b5" /><path d="M1 8h28v7H1z" fill="#3ccb9c" /><path d="M12.500 8h5v20h-5z" fill="#fff1cf" /><path d="M15 8Q6 6 8 2t7 6q5-10 7-6t-7 6z" fill="#fff1cf" /></Icon>;
export const GlassIcon = () => <Icon><circle cx="12.500" cy="12.500" r="9" fill="#bfe0ff" stroke="#ffc56b" strokeWidth="3.600" /><path d="M19.500 19.500 27 27" stroke="#ffc56b" strokeWidth="5" strokeLinecap="round" /><path d="M8 11q1.500-4 5-4" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" /></Icon>;
