// node test.js — provera bodovanja i cele nasumične partije.
const assert = require('assert');
const J = require('./jamb.js');
const R = Object.fromEntries(J.ROWS.map((r, i) => [r, i]));
const sc = (row, dice, rolls = 1) => J.score(R[row], dice, rolls);

// brojevi
assert.equal(sc('1', [1, 1, 3, 4, 5]), 2);
assert.equal(sc('6', [6, 6, 6, 6, 6, 6]), 30, 'sa 6 kockica računa se najviše 5');
assert.equal(sc('4', [1, 2, 3, 5, 6]), 0);
// max / min
assert.equal(sc('Max', [6, 6, 5, 4, 1]), 22);
assert.equal(sc('Max', [6, 6, 5, 4, 1, 1]), 22, 'najvećih 5 od 6');
assert.equal(sc('Min', [6, 6, 5, 4, 1, 1]), 17, 'najmanjih 5 od 6');
// kenta
assert.equal(sc('Kenta', [1, 2, 3, 4, 5], 1), 66);
assert.equal(sc('Kenta', [2, 3, 4, 5, 6], 2), 56);
assert.equal(sc('Kenta', [5, 3, 1, 4, 2, 2], 3), 46);
assert.equal(sc('Kenta', [1, 2, 3, 4, 6]), 0);
// triling / ful / poker / jamb
assert.equal(sc('Triling', [5, 5, 5, 1, 2]), 35);
assert.equal(sc('Triling', [2, 2, 2, 6, 6, 6]), 38, 'bira se veći triling');
assert.equal(sc('Triling', [5, 5, 1, 2, 3]), 0);
assert.equal(sc('Ful', [5, 5, 5, 2, 2]), 49);
assert.equal(sc('Ful', [2, 2, 2, 6, 6, 6]), 52, '3×6 + 2×2 + 30');
assert.equal(sc('Ful', [4, 4, 4, 4, 3, 3]), 48, '3×4 + 2×3 + 30');
assert.equal(sc('Ful', [5, 5, 5, 5, 5]), 0, 'jamb nije ful');
assert.equal(sc('Ful', [5, 5, 5, 1, 2]), 0);
assert.equal(sc('Poker', [3, 3, 3, 3, 6]), 52);
assert.equal(sc('Poker', [3, 3, 3, 6, 6]), 0);
assert.equal(sc('Jamb', [6, 6, 6, 6, 6]), 80);
assert.equal(sc('Jamb', [1, 1, 1, 1, 1, 4]), 55);
assert.equal(sc('Jamb', [6, 6, 6, 6, 5]), 0);

// zbirovi kolone
const col = Array(13).fill(null);
assert.deepEqual(J.sums(col), { s1: 0, bonus: false, s2: 0, s3: 0, total: 0 });
Object.assign(col, [3, 6, 9, 12, 15, 18]); // 63 -> +30
assert.equal(J.sums(col).s1, 93);
col[6] = 28; assert.equal(J.sums(col).s2, 0, 'razlika se računa tek kad su upisani max, min i jedinice');
col[7] = 8; assert.equal(J.sums(col).s2, 60, '(28-8)×3');
Object.assign(col, { 8: 66, 9: 35, 10: 49, 11: 52, 12: 80 });
assert.deepEqual(J.sums(col), { s1: 93, bonus: true, s2: 60, s3: 282, total: 435 });
const low = Array(13).fill(null); Object.assign(low, [1, 4, 6, 8, 10, 30]); // 59 -> bez bonusa
assert.equal(J.sums(low).s1, 59);

// pravila kolona
function fresh(n = 2, nDice = 6) {
  const s = J.newGame(nDice);
  for (let i = 0; i < n; i++) J.join(s, 'p' + i, 'Igrač ' + i);
  J.start(s);
  return s;
}
let s = fresh();
assert.equal(J.join(s, 'x', 'kasni'), false, 'nema ulaska posle početka');
assert.equal(J.canWrite(s, 's', 0), false, 'nema upisa pre bacanja');
assert.equal(J.hold(s, 0), false, 'nema čuvanja pre bacanja');
J.roll(s, () => 3);
assert.ok(J.canWrite(s, 'd', 0) && !J.canWrite(s, 'd', 1), 'nadole: samo prvo prazno');
assert.ok(J.canWrite(s, 'u', 12) && !J.canWrite(s, 'u', 11), 'nagore: samo poslednje prazno');
assert.ok(J.canWrite(s, 's', 5) && J.canWrite(s, 'n', 5), 'slobodna uvek, najava odmah posle 1. bacanja');
J.hold(s, 0); J.roll(s, () => 4);
assert.deepEqual(s.dice, [3, 4, 4, 4, 4, 4], 'čuvana kockica ostaje');
assert.equal(J.canWrite(s, 'n', 5), false, 'najava bez najave posle 2. bacanja ne može');
assert.equal(J.announce(s, 5), false, 'najava samo posle 1. bacanja');
J.roll(s, () => 4);
assert.equal(J.roll(s, () => 1), false, 'najviše 3 bacanja');
J.write(s, 's', 3);
assert.equal(s.players[0].sheet.s[3], 20);
assert.equal(s.turn, 1, 'potez prelazi na sledećeg');
assert.deepEqual([s.rolls, s.ann, s.held.some(Boolean)], [0, null, false]);
// najava
J.roll(s, () => 2); J.announce(s, R.Jamb);
assert.ok(!J.canWrite(s, 's', 0) && !J.canWrite(s, 'n', 0) && J.canWrite(s, 'n', R.Jamb), 'posle najave samo najavljeno polje');
J.roll(s, () => 2); J.write(s, 'n', R.Jamb);
assert.equal(s.players[1].sheet.n[R.Jamb], 60);
// ostala samo najava -> mora najava pre drugog bacanja
s = fresh(1);
for (const c of ['d', 's', 'u']) s.players[0].sheet[c].fill(1);
J.roll(s, () => 6);
assert.equal(J.canRoll(s), false);
J.announce(s, 0);
assert.equal(J.canRoll(s), true);

// cela nasumična partija: nikad zaglavljena, tačno 52 poteza po igraču, zbir se slaže
function playout(n, nDice, seed) {
  let x = seed;
  const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const d6 = () => 1 + Math.floor(rnd() * 6);
  const g = fresh(n, nDice);
  let turns = 0;
  while (g.phase === 'play') {
    const who = g.turn;
    assert.ok(J.canRoll(g));
    J.roll(g, d6);
    for (;;) {
      const sh = g.players[g.turn].sheet;
      if (g.rolls === 1 && g.ann == null && rnd() < 0.3) {
        const free = sh.n.map((v, i) => (v === null ? i : -1)).filter(i => i >= 0);
        if (free.length) J.announce(g, free[Math.floor(rnd() * free.length)]);
      }
      if (J.canRoll(g) && rnd() < 0.6) { g.dice.forEach((_, i) => rnd() < 0.4 && J.hold(g, i)); J.roll(g, d6); continue; }
      const legal = [];
      for (const c of J.COLS) for (let r = 0; r < 13; r++) if (J.canWrite(g, c, r)) legal.push([c, r]);
      if (!legal.length) { assert.ok(J.canRoll(g) || J.canAnnounce(g, sh.n.indexOf(null)), 'zaglavljeno'); if (J.canRoll(g)) J.roll(g, d6); else J.announce(g, sh.n.indexOf(null)); continue; }
      const [c, r] = legal[Math.floor(rnd() * legal.length)];
      assert.notEqual(J.write(g, c, r), false);
      break;
    }
    turns++;
    if (g.phase === 'play') assert.equal(g.turn, (who + 1) % n);
  }
  assert.equal(turns, 52 * n);
  for (const p of g.players) {
    assert.ok(J.full(p.sheet));
    assert.equal(J.total(p.sheet), J.COLS.reduce((t, c) => t + J.sums(p.sheet[c]).total, 0));
    assert.ok(Number.isInteger(J.total(p.sheet)));
  }
  assert.notEqual(J.rematch(g), false);
  assert.deepEqual([g.phase, g.turn, J.total(g.players[0].sheet)], ['play', 1 % n, 0], 'revanš: prazni listići, počinje sledeći igrač');
  return g;
}
for (let seed = 1; seed <= 300; seed++) playout(1 + (seed % 4), seed % 2 ? 5 : 6, seed);

console.log('OK — bodovanje, pravila kolona i 300 nasumičnih partija');
