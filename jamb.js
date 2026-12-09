// Jamb: pravila i bodovanje, bez DOM-a (isti fajl koriste stranica i test.js).
(function (root) {
  'use strict';

  const ROWS = ['1', '2', '3', '4', '5', '6', 'Max', 'Min', 'Kenta', 'Triling', 'Ful', 'Poker', 'Jamb'];
  // nadole, slobodna, nagore, najava (uvek) + ručna, dojava, od sredine, do sredine, obavezna (po izboru)
  const ALL = ['d', 's', 'u', 'n', 'r', 'dj', 'm', 'a', 'o'];
  const BASE = ['d', 's', 'u', 'n'];
  const COLS = BASE;
  // Od sredine: od Max ka jedinicama i od Min ka jambu. Do sredine: od jedinica ka Max i od jamba ka Min.
  const CHAINS = { m: [[6, 5, 4, 3, 2, 1, 0], [7, 8, 9, 10, 11, 12]], a: [[0, 1, 2, 3, 4, 5, 6], [12, 11, 10, 9, 8, 7]] };
  const sum = a => a.reduce((x, y) => x + (y || 0), 0);

  // Poeni za red `row` (0..12) sa datim kockicama; sa 6 kockica računa se najboljih 5.
  function score(row, dice, rolls) {
    const c = [0, 0, 0, 0, 0, 0, 0];
    dice.forEach(d => c[d]++);
    const sorted = [...dice].sort((a, b) => a - b);
    const kind = (n, bonus) => {
      for (let v = 6; v >= 1; v--) if (c[v] >= n) return n * v + bonus;
      return 0;
    };
    if (row < 6) return (row + 1) * Math.min(c[row + 1], 5);
    switch (row) {
      case 6: return sum(sorted.slice(-5));
      case 7: return sum(sorted.slice(0, 5));
      case 8: {
        const run = (a, b) => { for (let i = a; i <= b; i++) if (!c[i]) return false; return true; };
        return run(1, 5) || run(2, 6) ? [66, 56, 46][rolls - 1] : 0;
      }
      case 9: return kind(3, 20);
      case 10: {
        let best = 0;
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++)
          if (a !== b && c[a] >= 3 && c[b] >= 2) best = Math.max(best, 3 * a + 2 * b + 30);
        return best;
      }
      case 11: return kind(4, 40);
      case 12: return kind(5, 50);
    }
    return 0;
  }

  // Zbirovi jedne kolone (niz od 13 polja, null = prazno).
  function sums(col) {
    const top = sum(col.slice(0, 6));
    const bonus = top >= 60;
    const s1 = top + (bonus ? 30 : 0);
    // Min veći od Max: razlika se računa kao 0.
    const s2 = [col[0], col[6], col[7]].every(x => x != null) ? Math.max(0, col[6] - col[7]) * col[0] : 0;
    const s3 = sum(col.slice(8));
    return { s1, bonus, s2, s3, total: s1 + s2 + s3 };
  }
  const total = sheet => sum(Object.keys(sheet).map(c => sums(sheet[c]).total));
  const full = sheet => Object.values(sheet).every(col => col.every(x => x != null));
  const othersFull = (sh, except) => Object.keys(sh).every(c => except.includes(c) || sh[c].every(x => x != null));

  const normCols = cols => ALL.filter(c => BASE.includes(c) || (cols || []).includes(c));
  const colsOf = s => s.cols || BASE; // igre napravljene pre izbora kolona imaju samo osnovne 4
  const emptySheet = cols => Object.fromEntries(cols.map(c => [c, Array(13).fill(null)]));
  const clampMax = m => Math.min(6, Math.max(2, Math.round(+m) || 2));
  const maxOf = s => s.max || 4; // stare igre: do 4
  const newGame = (nDice, cols, max) => ({ v: 0, n: 0, phase: 'lobby', nDice: nDice === 5 ? 5 : 6, cols: normCols(cols), max: clampMax(max), players: [], starter: 0 });

  function resetTurn(s) {
    s.rolls = 0;
    s.dice = Array(s.nDice).fill(0);
    s.held = Array(s.nDice).fill(false);
    s.ann = null;
  }

  function join(s, id, name) {
    if (s.phase !== 'lobby' || s.players.length >= maxOf(s) || s.players.some(p => p.id === id)) return false;
    s.players.push({ id, name: String(name || 'Igrač').trim().slice(0, 16) || 'Igrač' });
  }

  // Podešavanja partije menjaju se samo pre početka.
  function setup(s, o) {
    if (s.phase !== 'lobby') return false;
    if (o.nDice) s.nDice = o.nDice === 5 ? 5 : 6;
    if (o.cols) s.cols = normCols(o.cols);
    if (o.max) s.max = Math.max(clampMax(o.max), s.players.length);
  }

  function start(s) {
    if (!s.players.length || s.phase === 'play') return false;
    s.cols = colsOf(s);
    s.players.forEach(p => { p.sheet = emptySheet(s.cols); });
    s.phase = 'play';
    s.turn = s.starter % s.players.length;
    s.last = null;
    s.dir = null;
    s.aborted = false;
    s.endedAt = null;
    s.gid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    resetTurn(s);
  }

  // Prekid partije: završava je za sve, sa poenima koliko ih je bilo.
  function abort(s) {
    if (s.phase !== 'play') return false;
    s.phase = 'end'; s.aborted = true; s.endedAt = Date.now();
    s.rolls = 0; s.ann = null; s.dir = null;
  }

  function rematch(s) {
    if (s.phase !== 'end') return false;
    s.starter++;
    return start(s);
  }

  // Posle partije nazad u sobu, da se promene kolone ili kockice.
  function toLobby(s) {
    if (s.phase !== 'end') return false;
    s.starter++;
    s.phase = 'lobby';
  }

  const sheetOf = s => s.players[s.turn].sheet;
  // Dojava: polje koje je prethodni igrač najavio igrač na potezu mora da igra u koloni Dojava (ako je prazno).
  function forced(s) {
    if (s.phase !== 'play' || s.dir == null) return null;
    const dj = sheetOf(s).dj;
    return dj && dj[s.dir] === null ? s.dir : null;
  }

  function canWrite(s, col, row) {
    if (s.phase !== 'play' || s.rolls < 1) return false;
    const sh = sheetOf(s);
    if (!sh[col] || sh[col][row] !== null) return false;
    const f = forced(s);
    if (f != null) return col === 'dj' && row === f;
    if (s.ann != null) return col === 'n' && row === s.ann; // najavljeno: samo to polje
    switch (col) {
      case 'd': return sh.d.indexOf(null) === row;
      case 'u': return sh.u.lastIndexOf(null) === row;
      case 's': return true;
      case 'n': // upis odmah posle prvog bacanja ne traži najavu
      case 'r': return s.rolls === 1;
      case 'm':
      case 'a': return CHAINS[col].some(order => order.find(r => sh[col][r] === null) === row);
      case 'dj': return othersFull(sh, ['dj', 'o']); // bez dojave se popunjava tek kad ostane samo ona
      case 'o': return othersFull(sh, ['o']) && sh.o.indexOf(null) === row;
    }
    return false;
  }

  function canRoll(s) {
    if (s.phase !== 'play' || s.rolls >= 3) return false;
    if (s.rolls !== 1 || s.ann != null) return true;
    // Najava i ručna se upisuju samo posle prvog bacanja: ako posle drugog ne bi bilo gde da se upiše, mora sad.
    const later = Object.assign({}, s, { rolls: 2 });
    return Object.keys(sheetOf(s)).some(c => ROWS.some((_, r) => canWrite(later, c, r)));
  }

  function roll(s, rnd) {
    if (!canRoll(s)) return false;
    s.dice = s.dice.map((d, i) => (s.rolls > 0 && s.held[i] ? d : rnd()));
    s.rolls++;
  }

  function hold(s, i) {
    if (s.phase !== 'play' || s.rolls < 1 || s.rolls >= 3 || !(i in s.held)) return false;
    s.held[i] = !s.held[i];
  }

  function canAnnounce(s, row) {
    return s.phase === 'play' && s.rolls === 1 && s.ann == null && forced(s) == null && sheetOf(s).n[row] === null;
  }

  function announce(s, row) {
    if (!canAnnounce(s, row)) return false;
    s.ann = row;
  }

  function write(s, col, row) {
    if (!canWrite(s, col, row)) return false;
    const pts = score(row, s.dice, s.rolls);
    sheetOf(s)[col][row] = pts;
    s.last = { p: s.turn, col, row, pts };
    s.dir = colsOf(s).includes('dj') && s.ann != null ? s.ann : null;
    if (s.players.every(p => full(p.sheet))) { s.phase = 'end'; s.endedAt = Date.now(); s.rolls = 0; s.ann = null; s.dir = null; return; }
    s.turn = (s.turn + 1) % s.players.length;
    resetTurn(s);
  }

  const api = { ROWS, ALL, BASE, COLS, score, sums, total, full, colsOf, maxOf, newGame, join, setup, start, rematch, toLobby, abort, forced, canRoll, roll, hold, canAnnounce, announce, canWrite, write };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Jamb = api;
})(this);
