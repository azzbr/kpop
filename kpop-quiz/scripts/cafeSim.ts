// Cloud Café: what a day is worth for a pretend player. `act` = seconds between two taps, `slip` = how far off a pour is.
//   npx tsx scripts/cafeSim.ts
import { createRng } from '../src/games/engine/rng';
import { MARKS, TICK_HZ, addPearls, addTopping, createCafe, dayDone, newCup, serve, startPour, step, stopPour, whatsWrong } from '../src/components/games/cloudCafeLogic';

const PLAYERS = { 'first tries': { act: 1.7, slip: 0.12 }, casual: { act: 1.05, slip: 0.08 }, good: { act: 0.65, slip: 0.045 }, expert: { act: 0.38, slip: 0.02 } };
for (const [name, p] of Object.entries(PLAYERS)) for (const day of [1, 2, 3, 4, 6]) {
  const s: number[] = []; let done = 0, served = 0;
  for (let g = 0; g < 60; g++) {
    const c = createCafe(createRng(g * 7 + day), day); let wait = 0, stopAt = 0, who = -1;
    while (!c.over) {
      step(c);
      if (c.pouring >= 0) { if ((c.cup.layers[c.cup.layers.length - 1]?.to ?? 0) >= stopAt) { stopPour(c); wait = p.act * TICK_HZ; } continue; }
      if (--wait > 0) continue;
      const f = c.seats.find(q => q?.id === who) ?? [...c.seats].filter(q => q).sort((a, b) => a!.patience - b!.patience)[0]; if (!f) continue;
      if (who !== f.id) { who = f.id; if (c.cup.layers.length) newCup(c); wait = p.act * TICK_HZ * 1.2; continue; }
      const o = f.order, n = c.cup.layers.length, slip = (Math.random() + Math.random() - 1) * p.slip * 1.6; wait = p.act * TICK_HZ;
      const bad = whatsWrong(c.cup, o);
      if (bad === 'less' || bad === 'flavour') newCup(c);
      else if (n < o.flavours.length) { stopAt = (o.flavours.length === 2 ? MARKS[n] : MARKS[1]) + slip; startPour(c, o.flavours[n]); }
      else if (bad === 'more') { stopAt = MARKS[1]; startPour(c, o.flavours[n - 1]); }
      else if (c.cup.pearls !== o.pearls) addPearls(c, o.pearls < 0 ? c.cup.pearls : o.pearls);
      else if (c.cup.topping !== o.topping) addTopping(c, o.topping < 0 ? c.cup.topping : o.topping);
      else serve(c, c.seats.indexOf(f));
    }
    s.push(c.score); served += c.served; if (dayDone(c)) done++;
  }
  s.sort((a, b) => a - b);
  console.log(`${name.padEnd(12)} day ${day}  middle ${s[30]}  high ${s[54]}  served ${(served / 60).toFixed(1)}  goal reached ${Math.round(done / 0.6)}%`);
}
