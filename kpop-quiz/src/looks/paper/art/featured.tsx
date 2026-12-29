// The seven large pictures of the game of the day (homeLogic.SHOWPIECES), 770 × 400, like a page of a pop-up book.
// `back` lies inside the white frame; `front` stands in front of it and may stick out at the top. The name
// card covers the bottom left corner (about 0–290 × 250–400), so nothing important lives there.
import type { ReactNode } from 'react';
import type { BopPose } from './Bop';
import { At, Cut, Face, Pen, Strip } from './kit';
import { GEMS } from './scenesPuzzle';
import { INK, P, bowl, box, dot, star } from './shapes';

export interface Showpiece {
  back: ReactNode;
  /** Between the frame and Bop. */
  behind?: ReactNode;
  /** In front of Bop. */
  front?: ReactNode;
  bop: { x: number; y: number; s: number; r?: number; pose: BopPose; band?: boolean };
}
const bg = (f: string) => <path d="M-10-10h790v420H-10z" fill={f} />;
const cloud = (x: number, y: number, s: number, f = '#fff') => <At x={x} y={y} s={s}><Cut d="M0 40q-4-26 24-24 14-26 44-14 28-12 36 14 28 0 26 24z" f={f} z={4} /></At>;
const token = (x: number, y: number, s: number, f: string, face: string = INK, r = 0) => <At x={x} y={y} r={r}><Cut d={box(-s / 2, -s / 2, s, s, s / 4)} f={f} z={8} /><Face x={0} y={-s * 0.08} s={s / 40} f={face} /></At>;
const coin = (x: number, y: number, r: number) => <g key={x}><Cut d={dot(x, y, r)} f={P.gold} z={4} /><path d={dot(x, y, r * 0.68)} fill={P.mustard} /><Pen d={`M${x - r * 0.3} ${y - r * 0.25}q${r * 0.2}-${r * 0.25} ${r * 0.45}-${r * 0.22}`} f="#fff" w={3} /></g>;
const melon = (x: number, y: number, r: number, turn: number) => <At x={x} y={y} r={turn}><Cut d={bowl(0, 0, r)} f={P.leaf} z={7} /><path d={bowl(0, 0, r * 0.88)} fill="#e9f7d4" /><path d={bowl(0, 0, r * 0.78)} fill={P.rose} /><Pen d={`M${-r * 0.4} ${r * 0.2}v${r * 0.12}M${-r * 0.1} ${r * 0.4}v${r * 0.12}M${r * 0.24} ${r * 0.2}v${r * 0.12}M${r * 0.42} ${r * 0.36}l-2 ${r * 0.12}`} w={r * 0.1} /></At>;
const orange = (x: number, y: number, r: number, f: string, g: string) => <At x={x} y={y} r={14}><Cut d={dot(0, 0, r)} f={f} z={6} /><path d={dot(0, 0, r * 0.8)} fill={g} /><path d={[0, 60, 120, 180, 240, 300].map(a => `M0 0L${(Math.cos(a * Math.PI / 180) * r * 0.76).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * r * 0.76).toFixed(1)}`).join('')} stroke={f} strokeWidth={r * 0.1} /></At>;
const block = (x: number, y: number, s: number, f: string, r = 0, mood: 'smile' | 'oh' | 'open' = 'smile', ink: string = INK) => <At x={x} y={y} r={r}><Cut d={box(-s / 2, -s, s, s, s / 8)} f={f} z={6} /><Face x={0} y={-s * 0.56} s={s / 46} mood={mood} f={ink} /></At>;
const code = (x: number, y: number, w: number, f: string, inside: ReactNode) => <At x={x} y={y}><Cut d={`M0 10Q0 0 10 0h20l8 10h20l8-10h${w - 76}q10 0 10 10v32q0 10-10 10H66l-8 10H38l-8-10H10Q0 52 0 42z`} f={f} z={6} />{inside}</At>;

export const FEATURED: Record<string, Showpiece> = {
  kpop_rush: {
    back: <>
      {bg(P.peach)}
      <Cut d={dot(470, 190, 112)} f={P.cream} z={3} />{cloud(70, 34, 0.9, '#fff3dc')}{cloud(620, 24, 0.7, '#fff3dc')}
      <g className="pt-pop pt-pop-1"><Cut d="M-10 180h64v-60h60v40h50v-80h64v110h52v-60h56v50h60v-90h66v80h60v-50h60v70h48v-110h70v60h80v280H-10z" f="#f3a37c" z={4} /></g>
      <g className="pt-pop pt-pop-2"><Cut d="M-10 260V150h90v50h44v-90h74v110h40v-50h30v210H-10zM780 260V130h-80v50h-40V90h-76v130h-46v-40h-26v190h268z" f="#dd6f5e" z={6} />
        <path d="M18 170h16v20H18zM46 170h16v20H46zM18 206h16v20H18zM140 130h16v22h-16zM168 130h16v22h-16zM140 168h16v22h-16zM600 112h16v22h-16zM630 112h16v22h-16zM600 152h16v22h-16zM630 192h16v22h-16zM718 152h16v22h-16zM744 152h16v22h-16zM718 192h16v22h-16z" fill="#ffe3b0" /></g>
      <Cut d="M-10 332 330 210h110l340 122v90H-10z" f={P.road} z={5} /><path d="M-10 344 332 214M438 214 780 344" stroke="#5a7390" strokeWidth="5" />
      <path d="M374 220h22l4 26h-30zM366 262h38l8 44h-54zM350 322h70l14 80H336z" fill="#f7f3ea" />
    </>,
    behind: <>
      {coin(236, 236, 17)}{coin(276, 200, 15)}{coin(310, 172, 13)}
      <At x={612} y={300}><Cut d="M-66 34l8-52 30-34h72l30 34 8 52q0 10-10 10H-56q-10 0-10-10z" f={P.pool} z={8} /><path d="M-42-16l22-24h60l22 24z" fill="#d9f6f5" /><path d="M8-42v26" stroke={P.pool} strokeWidth="7" /><path d={`${dot(-50, 8, 8)}${dot(66, 8, 8)}`} fill={P.honey} /><Cut d={dot(-34, 44, 17)} f={INK} z={3} /><Cut d={dot(50, 44, 17)} f={INK} z={3} /><path d={`${dot(-34, 44, 7)}${dot(50, 44, 7)}`} fill={P.steel} /></At>
      <Pen d="M284 176h-34M296 214h-46M292 250h-26" f="#fff" w={7} o={0.8} />
    </>,
    bop: { x: 306, y: 40, s: 1, pose: 'run' },
  },
  sparkle_match: {
    back: <>
      {bg('#4a2f78')}
      <path d="M385 200 180-10h410zM385 200 780 60v240z" fill="#5d3f92" /><path d="M385 200-10 60v240zM385 200 250 410h270z" fill="#553787" />
      <g className="pt-pop pt-pop-1"><Cut d="M-10-10h790v60l-30 52-26-46-40 20-32-34-44 62-40-74-60 18-52-22-64 14-58-18-46 30-40-26-36 70-44-62-40 30-34-26-50 44-24-20z" f="#38215f" z={8} /></g>
      <g className="pt-pop pt-pop-2"><Cut d="M-10 410V290l60-70 44 50 50-34 70 70 76 20 100-18 90 22 80-50 56 26 48-86 46 60 40-34 30 20v144z" f="#6c4aa8" z={6} /></g>
      <Cut d="M-10 410v-50q180-50 400-24t390-26v100z" f="#38215f" z={6} />
      <At x={92} y={204} s={0.8} r={-14}>{GEMS.green}</At><At x={694} y={150} s={0.9} r={16}>{GEMS.gold}</At><At x={640} y={356} s={0.8} r={-10}>{GEMS.red}</At><At x={736} y={330} s={1} r={8}>{GEMS.green}</At>
      <path d={`${star(160, 120, 13, 0.3, 4)}${star(560, 96, 15, 0.3, 4)}${star(620, 236, 11, 0.3, 4)}${star(238, 172, 9, 0.3, 4)}${star(520, 40, 8, 0.3, 4)}`} fill="#fff" />
    </>,
    behind: <><Pen d="M290 116Q400-70 540 116" f="#fff" w={5} dash="1 13" o={0.75} /></>,
    front: <><At x={284} y={114} s={1.35} r={-12}>{GEMS.red}</At><At x={414} y={-8} s={1.3}>{GEMS.gold}</At><At x={546} y={110} s={1.3} r={10}>{GEMS.green}</At></>,
    bop: { x: 294, y: 62, s: 0.98, pose: 'cheer' },
  },
  ninja_slice: {
    back: <>
      {bg('#2d4a72')}
      <Cut d={dot(560, 116, 92)} f={P.cream} z={3} /><path d={`${dot(530, 96, 14)}${dot(590, 142, 10)}${dot(586, 84, 7)}`} fill="#f3dfae" />{cloud(610, 150, 1, '#4b6b98')}{cloud(80, 50, 0.9, '#3c5a86')}
      <g className="pt-pop pt-pop-1"><Cut d="M-10 410V240q90-80 190-24t190-20 200 30 210-30v214z" f="#24406a" z={5} /></g>
      <g className="pt-pop pt-pop-2">{[[34, 0], [84, -8], [700, 6], [744, -4]].map(([x, r]) => <At key={x} x={x} y={400} r={r}><Strip d="M0 0V-430" f="#3fa06a" w={20} z={6} /><path d="M-11-90h22M-11-190h22M-11-290h22" stroke="#2a7a4e" strokeWidth="6" /><Cut d="M6-196q40-34 66-20-24 26-66 20zM-6-296q-36-34-62-22 22 26 62 22z" f="#5bbf82" /></At>)}</g>
      <Cut d="M-10 410v-54q200-40 420-16t370-14v84z" f="#183054" z={5} />
    </>,
    behind: <><path d="M200 330Q470 250 690 20 560 280 226 340z" fill="#fff" opacity=".95" />{melon(230, 116, 62, -34)}{melon(300, 62, 62, 148)}</>,
    front: <>{orange(612, 214, 38, P.orange, '#ffd08a')}{orange(662, 316, 30, '#6fae3f', '#d6edab')}<At x={580} y={330}><Cut d={dot(0, 0, 25, 27)} f={P.red} z={6} /><Strip d="M0-26q0-14 12-18" f={P.leaf} w={6} z={2} /></At>
      <At x={549} y={156} r={32}><Strip d="M0 0v28" f={P.plum} w={13} z={4} /><Cut d={box(-22, -8, 44, 10, 4)} f={P.mustard} z={3} /><Cut d="M-8-8v-120q10-20 16-24v144z" f="#e8f1f7" z={5} /><path d="M2-8v-128l6-10v138z" fill={P.steel} opacity=".5" /></At>
      <path d={`${dot(330, 150, 8)}${dot(268, 168, 6)}${dot(354, 96, 6)}${dot(570, 250, 6)}${dot(642, 262, 5)}`} fill={P.rose} /></>,
    bop: { x: 312, y: 56, s: 1, pose: 'slice', band: true },
  },
  flight_compass: {
    back: <>
      {bg('#9ed9e6')}{cloud(80, 70, 1.3)}{cloud(610, 120, 1.2)}{cloud(480, 26, 0.7)}
      <g className="pt-pop pt-pop-1"><Cut d={dot(410, 640, 420)} f={P.sea} z={8} /><path d="M150 330q60-64 130-60 40 14 6 50-10 30 20 60l-20 50H70q20-60 80-100zM400 236q60-20 120 0 40 30-10 44-20 40-70 30-60-20-40-74zM560 330q60-40 130 10l60 80H590q-60-40-30-90z" fill={P.lime} /></g>
      <At x={690} y={330}><Cut d={dot(0, 0, 58)} f="#fff" z={8} /><path d={dot(0, 0, 48)} fill={P.cream} /><path d="M0-42v10M0 42v-10M42 0h-10M-42 0h10" stroke={INK} strokeWidth="6" strokeLinecap="round" /><At r={48}><path d="M0-36 11 0h-22z" fill={P.red} /><path d="M0 36 11 0h-22z" fill={INK} /></At></At>
      <Pen d="M60 250Q190 40 420 90t300 40" f="#fff" w={7} dash="1 18" />
    </>,
    behind: <At x={420} y={196} r={-8}><Cut d="M-190 30 210-70 60 110z" f="#c93f2a" z={10} /></At>,
    front: <At x={420} y={196} r={-8}><Cut d="M-190 30 210-70 20 60z" f={P.red} z={3} /><Cut d="M-190 30 20 60l-26 70z" f={P.coral} z={8} /><path d="M20 60 210-70-6 130z" fill="#ff8a70" /></At>,
    bop: { x: 338, y: -22, s: 0.86, r: -6, pose: 'pilot' },
  },
  paper_clash: {
    back: <>
      {bg(P.fog)}
      <path d={Array.from({ length: 14 }, (_, i) => `M${i * 60}-10v420`).join('') + Array.from({ length: 8 }, (_, i) => `M-10 ${i * 56}h790`).join('')} stroke="#d3dee6" strokeWidth="3" />
      <g className="pt-pop pt-pop-1"><Cut d="M-10 60q70-50 160-20t70 110q0 90-90 120t-140 6z" f={P.orange} z={10} /></g>
      <g className="pt-pop pt-pop-2"><Cut d="M780-10H560q-60 60-20 120t130 50 110 20zM780 260q-90-30-150 20t-20 130h170z" f={P.blue} z={10} /><path d="M780 260q-90-30-150 20t-20 130h170z" fill={P.green} /></g>
      <Pen d="M560 90h-70v-50" f={P.blue} w={30} o={0.45} /><Cut d={star(90, 130, 30)} f={P.honey} z={5} /><Cut d={star(700, 78, 26)} f="#8db8f2" z={5} /><Cut d={star(716, 344, 22)} f={P.mint} z={5} />
    </>,
    behind: <><Strip d="M196 170h70q24 0 24 24v80q0 24 24 24h66" f="#f7b26a" w={38} z={6} cap="butt" /></>,
    front: <>{token(490, 34, 54, '#235cab', '#fff', -5)}{token(612, 268, 58, P.leaf, '#fff', 6)}<At x={556} y={330} r={-24}><Strip d="M-36 26 40-22M-36-22 40 26" f={P.steel} w={11} z={6} /><Cut d={dot(-50, 34, 18)} f={P.red} z={5} /><path d={dot(-50, 34, 9)} fill={P.fog} /><Cut d={dot(-50, -32, 18)} f={P.red} z={5} /><path d={dot(-50, -32, 9)} fill={P.fog} /></At></>,
    bop: { x: 318, y: 52, s: 0.96, pose: 'run' },
  },
  stack_lab: {
    back: <>
      {bg('#ffe2a0')}<Cut d={dot(150, 120, 70)} f="#fff3cf" z={3} />{cloud(250, 60, 0.9)}{cloud(640, 190, 0.8)}
      <g className="pt-pop pt-pop-1"><Cut d="M-10 410V300h60v-40h50v60h60v-90h54v120h70v-60h60v80h260v-70h50v40h60v-90h50v50h76v110z" f="#fbd07a" z={4} /></g>
      <Cut d="M-10 410v-40q200-30 420-14t370-16v70z" f={P.lime} z={5} />
      <g className="pt-pop pt-pop-2"><Cut d="M676-10h34v420h-34z" f={P.brick} z={8} /><path d="M680 30l26 40-26 40 26 40-26 40 26 40-26 40 26 40-26 40 26 40" stroke="#d9705c" strokeWidth="5" fill="none" /><Cut d="M330 14h450v28H330z" f={P.red} z={8} /><path d={`M334 38${Array.from({ length: 20 }, () => 'l11-20 11 20').join('')}`} stroke="#fff" strokeWidth="4" fill="none" opacity=".8" /></g>
    </>,
    behind: <><Cut d={box(330, 372, 220, 14, 4)} f={P.bark} z={5} /><Cut d={box(356, 342, 170, 28, 6)} f={P.pool} z={6} />{block(396, 342, 62, P.coral, -2)}{block(480, 342, 62, P.green, 3, 'open')}<At x={438} y={272} r={2}><Cut d={box(-92, -12, 184, 24, 6)} f={P.violet} z={6} /></At></>,
    front: <><path d="M614 42v62" stroke={INK} strokeWidth="6" /><Pen d="M614 100q18 2 18 14t-18 12" w={8} />{block(614, 214, 78, P.mustard, 7, 'oh')}<Pen d="M560 244l-10 12M668 246l10 12" w={5} o={0.5} />
      <Pen d="M300 368V130M288 130h24M288 210h24M288 290h24M294 170h12M294 250h12" w={5} o={0.45} /></>,
    bop: { x: 344, y: 40, s: 0.74, pose: 'cheer' },
  },
  robo_quest: {
    back: <>
      {bg('#a6dcea')}{cloud(90, 40, 1)}{cloud(560, 20, 0.8)}
      <g className="pt-pop pt-pop-1"><Cut d="M-10 410V230q120-50 240-14t230-20 320 10v204z" f={P.lime} z={5} /></g>
      <g className="pt-pop pt-pop-2"><Cut d="M250 420 344 250h300l130 170z" f="#fff" z={8} /><path d="M344 250h100l-24 56H313zM544 250h100l42 56H556zM420 306h136l10 56H398zM686 306l42 56H566l-10-56z" fill="#bfe6ec" opacity=".0" /><path d="M313 306h373M284 362h444M444 250l-46 170M544 250l36 170" stroke="#bcd3df" strokeWidth="4" /><path d="M444 250h100l12 56H430zM430 306h126l10 56H414z" fill={P.honey} /></g>
    </>,
    behind: <>
      {code(36, 40, 176, P.mustard, <Pen d="M100 27h44M128 13l16 14-16 14" w={8} />)}{code(36, 94, 150, P.green, <Pen d="M92 40V30q0-14 14-14h16M110 4l14 12-14 12" w={8} />)}{code(36, 148, 196, P.violet, <Pen d="M104 27h50M138 13l16 14-16 14" f="#fff" w={8} />)}
    </>,
    front: <>
      <At x={632} y={238}><Strip d="M-26 76v34M26 76v34" f={P.road} w={20} z={5} /><Strip d="M-56 20-88-14M56 20l30 30" f={P.steel} w={16} z={5} /><Cut d={box(-54, -6, 108, 86, 16)} f="#fff" z={8} /><Cut d={dot(0, 38, 18)} f={P.red} z={2} /><Strip d="M0-88v-22" f={INK} w={8} /><Cut d={dot(0, -114, 13)} f={P.coral} z={4} /><Cut d={box(-64, -92, 128, 82, 20)} f={P.pool} z={8} /><path d={box(-48, -78, 96, 54, 14)} fill={P.navy} /><Face x={0} y={-57} s={1.6} f={P.mint} mood="open" /></At>
      <At x={530} y={340}><Cut d={box(-20, -36, 40, 66, 8)} f={P.leaf} z={6} /><Cut d={box(-9, -46, 18, 11, 3)} f={P.steel} z={2} /><path d="M5-24-11 4h9l-5 20 17-28H1z" fill={P.mustard} /></At>
    </>,
    bop: { x: 300, y: 48, s: 0.94, pose: 'point' },
  },
};
