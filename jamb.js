// Jamb: pravila i bodovanje, bez DOM-a (isti fajl koriste stranica i test.js).
(function (root) {
  'use strict';

  const ROWS = ['1', '2', '3', '4', '5', '6', 'Max', 'Min', 'Kenta', 'Triling', 'Ful', 'Poker', 'Jamb'];
  const COLS = ['d', 's', 'u', 'n']; // nadole, slobodna, nagore, najava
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
    const s2 = [col[0], col[6], col[7]].every(x => x != null) ? (col[6] - col[7]) * col[0] : 0;
    const s3 = sum(col.slice(8));
    return { s1, bonus, s2, s3, total: s1 + s2 + s3 };
  }
  const total = sheet => sum(COLS.map(c => sums(sheet[c]).total));
  const full = sheet => COLS.every(c => sheet[c].every(x => x != null));

  const emptySheet = () => Object.fromEntries(COLS.map(c => [c, Array(13).fill(null)]));
  const newGame = nDice => ({ v: 0, n: 0, phase: 'lobby', nDice: nDice === 5 ? 5 : 6, players: [], starter: 0 });

  function resetTurn(s) {
    s.rolls = 0;
    s.dice = Array(s.nDice).fill(0);
    s.held = Array(s.nDice).fill(false);
    s.ann = null;
  }

  function join(s, id, name) {
    if (s.phase !== 'lobby' || s.players.length >= 4 || s.players.some(p => p.id === id)) return false;
    s.players.push({ id, name: String(name || 'Igrač').trim().slice(0, 16) || 'Igrač' });
  }

  function start(s) {
    if (!s.players.length || s.phase === 'play') return false;
    s.players.forEach(p => { p.sheet = emptySheet(); });
    s.phase = 'play';
    s.turn = s.starter % s.players.length;
    s.last = null;
    resetTurn(s);
  }

  function rematch(s) {
    if (s.phase !== 'end') return false;
    s.starter++;
    return start(s);
  }

  const sheetOf = s => s.players[s.turn].sheet;
  const onlyNajavaLeft = sh => ['d', 's', 'u'].every(c => sh[c].every(x => x != null));

  function canRoll(s) {
    if (s.phase !== 'play' || s.rolls >= 3) return false;
    // Ostala samo najava: posle prvog bacanja mora najava (ili upis) pre sledećeg bacanja.
    return !(s.rolls === 1 && s.ann == null && onlyNajavaLeft(sheetOf(s)));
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
    return s.phase === 'play' && s.rolls === 1 && s.ann == null && sheetOf(s).n[row] === null;
  }

  function announce(s, row) {
    if (!canAnnounce(s, row)) return false;
    s.ann = row;
  }

  function canWrite(s, col, row) {
    if (s.phase !== 'play' || s.rolls < 1) return false;
    const sh = sheetOf(s);
    if (!sh[col] || sh[col][row] !== null) return false;
    if (s.ann != null) return col === 'n' && row === s.ann; // najavljeno: samo to polje
    if (col === 'd') return sh.d.indexOf(null) === row;
    if (col === 'u') return sh.u.lastIndexOf(null) === row;
    if (col === 'n') return s.rolls === 1; // upis odmah posle prvog bacanja ne traži najavu
    return true;
  }

  function write(s, col, row) {
    if (!canWrite(s, col, row)) return false;
    const pts = score(row, s.dice, s.rolls);
    sheetOf(s)[col][row] = pts;
    s.last = { p: s.turn, col, row, pts };
    if (s.players.every(p => full(p.sheet))) { s.phase = 'end'; s.rolls = 0; s.ann = null; return; }
    s.turn = (s.turn + 1) % s.players.length;
    resetTurn(s);
  }

  const api = { ROWS, COLS, score, sums, total, full, newGame, join, start, rematch, canRoll, roll, hold, canAnnounce, announce, canWrite, write };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Jamb = api;
})(this);
