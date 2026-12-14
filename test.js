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
const neg = Array(13).fill(null); Object.assign(neg, { 0: 2, 6: 21, 7: 23 });
assert.equal(J.sums(neg).s2, 0, 'Min > Max daje 0');
const low = Array(13).fill(null); Object.assign(low, [1, 4, 6, 8, 10, 30]); // 59 -> bez bonusa
assert.equal(J.sums(low).s1, 59);

// pravila kolona
function fresh(n = 2, nDice = 6, cols) {
  const s = J.newGame(nDice, cols, 6);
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

// dodatne kolone
const XC = ['r', 'dj', 'm', 'a', 'o'];
s = fresh(2, 6, XC);
assert.deepEqual(Object.keys(s.players[0].sheet), J.ALL, 'kolone u stalnom redosledu');
assert.deepEqual(J.newGame(6, ['zzz', 'r']).cols, ['d', 's', 'u', 'n', 'r'], 'nepoznate kolone se odbacuju, osnovne ostaju');
J.roll(s, () => 6);
assert.ok(J.canWrite(s, 'r', 4), 'ručna posle 1. bacanja');
assert.ok(J.canWrite(s, 'm', 6) && J.canWrite(s, 'm', 7) && !J.canWrite(s, 'm', 5), 'od sredine: Max i Min');
assert.ok(J.canWrite(s, 'a', 0) && J.canWrite(s, 'a', 12) && !J.canWrite(s, 'a', 6), 'do sredine: 1 i Jamb');
assert.ok(!J.canWrite(s, 'o', 0) && !J.canWrite(s, 'dj', 0), 'obavezna i dojava zaključane');
J.roll(s, () => 6);
assert.ok(!J.canWrite(s, 'r', 4), 'ručna ne posle 2. bacanja');
J.write(s, 'm', 6); // Max u od sredine
assert.equal(s.dir, null, 'bez najave nema dojave');
J.roll(s, () => 5);
assert.ok(J.canWrite(s, 'm', 6) && !J.canWrite(s, 'm', 5), 'drugi igrač: svoj listić');
J.write(s, 'a', 12);
// igrač 0 ponovo: od sredine sad ide na 6 (posle Max), do sredine kod igrača 1 počinje od Min ka gore
J.roll(s, () => 4);
assert.ok(J.canWrite(s, 'm', 5) && !J.canWrite(s, 'm', 6) && J.canWrite(s, 'm', 7));
// najava -> dojava za sledećeg
J.announce(s, 9); J.roll(s, () => 4); J.write(s, 'n', 9);
assert.equal(s.dir, 9);
assert.equal(J.forced(s), 9, 'sledeći igrač mora triling u dojavi');
J.roll(s, () => 2);
assert.ok(J.canWrite(s, 'dj', 9) && !J.canWrite(s, 's', 9) && !J.canAnnounce(s, 3), 'dojava: samo to polje, bez najave');
J.roll(s, () => 2); J.roll(s, () => 2);
J.write(s, 'dj', 9);
assert.equal(s.players[1].sheet.dj[9], 26);
assert.equal(s.dir, null);
// dojava već popunjena -> nema obaveze
s = fresh(2, 6, ['dj']);
s.players[1].sheet.dj[3] = 0;
J.roll(s, () => 4); J.announce(s, 3); J.write(s, 'n', 3);
assert.equal(J.forced(s), null);
// obavezna tek kad je sve ostalo puno, redom
s = fresh(1, 6, ['o']);
for (const c of ['d', 's', 'u', 'n']) s.players[0].sheet[c].fill(1);
J.roll(s, () => 1);
assert.ok(J.canWrite(s, 'o', 0) && !J.canWrite(s, 'o', 1));
// ostala samo ručna -> nema drugog bacanja
s = fresh(1, 6, ['r']);
for (const c of ['d', 's', 'u', 'n']) s.players[0].sheet[c].fill(1);
J.roll(s, () => 3);
assert.equal(J.canRoll(s), false);
// broj igrača
s = J.newGame(6, [], 3);
['a', 'b', 'c'].forEach(id => J.join(s, id, id));
assert.equal(J.join(s, 'd', 'd'), false, 'najviše 3');
J.setup(s, { max: 2 });
assert.equal(s.max, 3, 'ne ispod broja već prijavljenih');
J.setup(s, { max: 9 }); assert.equal(s.max, 6);
assert.equal(J.join(s, 'd', 'd'), undefined);
// prekid
s = fresh(2);
J.roll(s, () => 6); J.write(s, 's', 5);
assert.notEqual(J.abort(s), false);
assert.ok(s.phase === 'end' && s.aborted && s.endedAt);
assert.equal(J.total(s.players[0].sheet), 30);
assert.equal(J.abort(s), false);
J.toLobby(s); assert.equal(s.phase, 'lobby');
const g1 = (J.start(s), s.gid);
assert.ok(g1 && !s.aborted && J.total(s.players[0].sheet) === 0);

// cela nasumična partija: nikad zaglavljena, tačno 52 poteza po igraču, zbir se slaže
function playout(n, nDice, seed, cols) {
  let x = seed;
  const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const d6 = () => 1 + Math.floor(rnd() * 6);
  const g = fresh(n, nDice, cols);
  const nc = g.cols.length;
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
      for (const c of g.cols) for (let r = 0; r < 13; r++) if (J.canWrite(g, c, r)) legal.push([c, r]);
      if (!legal.length) { assert.ok(J.canRoll(g) || J.canAnnounce(g, sh.n.indexOf(null)), 'zaglavljeno ' + JSON.stringify(g)); if (J.canRoll(g)) J.roll(g, d6); else J.announce(g, sh.n.indexOf(null)); continue; }
      const [c, r] = legal[Math.floor(rnd() * legal.length)];
      assert.notEqual(J.write(g, c, r), false);
      break;
    }
    turns++;
    if (g.phase === 'play') assert.equal(g.turn, (who + 1) % n);
  }
  assert.equal(turns, 13 * nc * n);
  for (const p of g.players) {
    assert.ok(J.full(p.sheet));
    assert.equal(J.total(p.sheet), g.cols.reduce((t, c) => t + J.sums(p.sheet[c]).total, 0));
    assert.ok(Number.isInteger(J.total(p.sheet)));
  }
  assert.notEqual(J.rematch(g), false);
  assert.deepEqual([g.phase, g.turn, J.total(g.players[0].sheet)], ['play', 1 % n, 0], 'revanš: prazni listići, počinje sledeći igrač');
  return g;
}
for (let seed = 1; seed <= 600; seed++) {
  const cols = XC.filter((_, i) => (seed >> i) & 1); // sve kombinacije dodatnih kolona
  playout(1 + (seed % 6), seed % 2 ? 5 : 6, seed, cols);
}

// ---------- 2 na 2 ----------
{
  const t = J.newGame(6, [], 4, true);
  ['A', 'B', 'C', 'D'].forEach(x => J.join(t, x, x));
  assert.equal(J.join(t, 'E', 'E'), false, 'tim: najviše 4');
  assert.equal(J.maxOf(t), 4);
  J.setup(t, { pair: true });
  assert.deepEqual(t.players.map(p => p.id), ['A', 'D', 'B', 'C'], 'promena parova: A sa B');
  J.setup(t, { pair: true }); J.setup(t, { pair: true });
  assert.deepEqual(t.players.map(p => p.id), ['A', 'B', 'C', 'D'], 'tri promene vraćaju početne parove');
  assert.notEqual(J.start(t), false);
  assert.deepEqual(J.sides(t).map(x => x.name), ['A i C', 'B i D']);
  assert.deepEqual(J.actors(t), [0], 'prvi baca A');
  assert.equal(J.canWrite(t, 's', 0), false, 'pre bacanja nema upisa');
  assert.equal(J.canPass(t), false, 'ne preda se bez bacanja');
  const six = () => 6;
  J.roll(t, six);
  assert.equal(J.canWrite(t, 's', 12, 0), false, 'dok traju bacanja tima, ne upisuje se');
  assert.ok(J.canAnnounce(t, 12), 'prvi saigrač najavljuje posle prvog bacanja');
  J.roll(t, six);
  J.pass(t);
  assert.deepEqual(J.actors(t), [2], 'pa baca C');
  assert.equal(t.rolls, 0);
  assert.equal(J.canAnnounce(t, 12), false);
  J.roll(t, () => 1);
  J.pass(t);
  assert.equal(J.canRoll(t), false, 'posle oba bacanja nema više bacanja');
  assert.deepEqual(J.actors(t), [0, 2], 'biraju oba');
  assert.equal(t.cands.length, 2);
  assert.equal(J.canWrite(t, 'n', 12, 0), false, 'najava bez najave tek posle prvog bacanja');
  assert.ok(J.canWrite(t, 'n', 12, 1), 'C je bacio jednom: najava odmah');
  J.write(t, 's', 12, 0);
  assert.equal(t.teams[0].sheet.s[12], 80, 'upisan A-ov jamb šestica');
  assert.deepEqual([t.last.p, t.last.t], [0, 0]);
  assert.equal(t.turn, 1, 'sada tim B i D');
  assert.deepEqual(J.actors(t), [1]);
  // tim B/D: najava prvog važi za oba bacanja
  J.roll(t, () => 2);
  J.announce(t, 3);
  J.pass(t);
  J.roll(t, () => 4); J.pass(t);
  assert.ok(J.canWrite(t, 'n', 3, 0) && J.canWrite(t, 'n', 3, 1));
  assert.equal(J.canWrite(t, 's', 3, 1), false, 'najavljeno: samo to polje');
  J.write(t, 'n', 3, 1);
  assert.equal(t.teams[1].sheet.n[3], 20);
  assert.deepEqual(J.actors(t), [2], 'sledeći put tim A/C počinje C');
  // isti potez: drugi pokušaj upisa (oba kliknu) se odbija
  assert.equal(J.write(t, 'n', 3, 1), false);
}

// cela timska partija: nikad zaglavljena, 13 × kolone poteza po timu, oba saigrača bacaju
function teamPlayout(nDice, seed, cols) {
  let x = seed;
  const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const d6 = () => 1 + Math.floor(rnd() * 6);
  const g = J.newGame(nDice, cols, 4, true);
  for (let i = 0; i < 4; i++) J.join(g, 'p' + i, 'I' + i);
  if (seed % 3) J.setup(g, { pair: true });
  J.start(g);
  const nc = g.cols.length;
  let turns = 0;
  const rolledBy = new Set();
  while (g.phase === 'play') {
    const team = g.turn;
    for (let sub = 0; sub < 2; sub++) {
      const [who] = J.actors(g);
      assert.ok(g.teams[team].m.includes(who));
      rolledBy.add(who);
      assert.ok(J.canRoll(g));
      J.roll(g, d6);
      if (sub === 0 && g.ann == null && rnd() < 0.3) {
        const free = g.teams[team].sheet.n.map((v, i) => (v === null ? i : -1)).filter(i => i >= 0);
        if (free.length) J.announce(g, free[Math.floor(rnd() * free.length)]);
      }
      while (J.canRoll(g) && rnd() < 0.6) { g.dice.forEach((_, i) => rnd() < 0.4 && J.hold(g, i)); J.roll(g, d6); }
      assert.notEqual(J.pass(g), false);
    }
    const legal = [];
    for (const ci of [0, 1]) for (const c of g.cols) for (let r = 0; r < 13; r++) if (J.canWrite(g, c, r, ci)) legal.push([c, r, ci]);
    assert.ok(legal.length, 'tim zaglavljen ' + JSON.stringify(g));
    const [c, r, ci] = legal[Math.floor(rnd() * legal.length)];
    assert.notEqual(J.write(g, c, r, ci), false);
    turns++;
    if (g.phase === 'play') assert.equal(g.turn, 1 - team);
  }
  assert.equal(turns, 13 * nc * 2);
  assert.equal(rolledBy.size, 4, 'svako je bacao');
  for (const sd of J.sides(g)) assert.ok(J.full(sd.sheet));
  assert.notEqual(J.rematch(g), false);
  assert.equal(J.total(g.teams[0].sheet), 0);
}
for (let seed = 1; seed <= 300; seed++) teamPlayout(seed % 2 ? 5 : 6, seed, XC.filter((_, i) => (seed >> i) & 1));

console.log('OK — bodovanje, pravila svih kolona, 600 nasumičnih partija (1–6 igrača) i 300 partija 2 na 2 (sve kombinacije kolona)');
