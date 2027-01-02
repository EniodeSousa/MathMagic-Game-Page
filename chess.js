// Chess: the rules, an opponent that plays at six strengths, the board on the page, and the people who sit beside one.
// How strong an opponent is changes from game to game at random, and is told only afterwards. Nothing here touches the grimoire.
const Chess = (() => {
  // ---------------------------------------------------------------- the rules
  // A square is rank * 16 + file, so that a step over the edge shows in the bits 0x88. White is positive, black negative.
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, LEAPS = [33, 31, 18, 14, -33, -31, -18, -14], ROOK = [1, -1, 16, -16], BISHOP = [17, 15, -17, -15], ALL = [...ROOK, ...BISHOP], RAYS = {[B]: BISHOP, [R]: ROOK, [Q]: ALL};
  const KEEP = new Uint8Array(128).fill(15); KEEP[0] = 13; KEEP[7] = 14; KEEP[4] = 12; KEEP[112] = 7; KEEP[119] = 11; KEEP[116] = 3; // castling that is still possible after something has moved from or to a square
  const seedOf = (() => { let s = 20240229; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; }; })(), keys = n => Int32Array.from({length: n}, seedOf), ZA = keys(13 * 128), ZB = keys(13 * 128), CA = keys(16), CB = keys(16), EA = keys(128), EB = keys(128), SA = seedOf(), SB = seedOf();
  // a move: from, to, the new piece of a pawn, and what is special about it
  const PASSING = 1, CASTLE = 2, DOUBLE = 3, from = m => m & 127, to = m => m >> 7 & 127, rises = m => m >> 14 & 7, kind = m => m >> 17, pack = (a, b, p = 0, k = 0) => a | b << 7 | p << 14 | k << 17;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), LETTER = ' PNBRQK';

  class Board {
    constructor(fen = START) {
      const [rows, turn, castle, ep, half] = fen.split(' '); this.b = new Int8Array(128); this.kings = [0, 0]; this.past = []; this.a = this.z = 0;
      rows.split('/').forEach((row, i) => { let f = 0; for (const c of row) if (c > '0' && c < '9') f += +c; else { const s = (7 - i) * 16 + f++, p = LETTER.indexOf(c.toUpperCase()); this.put(s, c === c.toUpperCase() ? p : -p); } });
      this.turn = turn === 'w' ? 1 : -1; if (this.turn < 0) { this.a ^= SA; this.z ^= SB; }
      this.castle = (castle.includes('K') ? 1 : 0) | (castle.includes('Q') ? 2 : 0) | (castle.includes('k') ? 4 : 0) | (castle.includes('q') ? 8 : 0); this.ep = ep && ep !== '-' ? 'abcdefgh'.indexOf(ep[0]) + (ep[1] - 1) * 16 : -1; this.half = +half || 0;
      this.a ^= CA[this.castle]; this.z ^= CB[this.castle]; if (this.ep >= 0) { this.a ^= EA[this.ep]; this.z ^= EB[this.ep]; }
    }
    put(s, p) { const was = this.b[s]; if (was) { this.a ^= ZA[(was + 6) * 128 + s]; this.z ^= ZB[(was + 6) * 128 + s]; } this.b[s] = p; if (p) { this.a ^= ZA[(p + 6) * 128 + s]; this.z ^= ZB[(p + 6) * 128 + s]; if (p === K) this.kings[0] = s; else if (p === -K) this.kings[1] = s; } }
    /** Does the side `by` attack this square? */
    hit(s, by) {
      const b = this.b; let t = s - 16 * by; if (!(t + 1 & 0x88) && b[t + 1] === P * by || !(t - 1 & 0x88) && b[t - 1] === P * by) return true;
      for (let i = 0; i < 8; i++) { t = s + LEAPS[i]; if (!(t & 0x88) && b[t] === N * by) return true; t = s + ALL[i]; if (!(t & 0x88) && b[t] === K * by) return true; }
      for (let i = 0; i < 8; i++) { const d = ALL[i], slider = (i < 4 ? R : B) * by; for (t = s + d; !(t & 0x88); t += d) { const p = b[t]; if (p) { if (p === slider || p === Q * by) return true; break; } } }
      return false;
    }
    check(side = this.turn) { return this.hit(this.kings[side > 0 ? 0 : 1], -side); }
    /** All moves, also those that leave the king in danger. */
    moves(captures = false) {
      const out = [], b = this.b, me = this.turn;
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; } const p = b[s] * me; if (p <= 0) continue;
        if (p === P) {
          const last = me > 0 ? 7 : 0, go = (t, k = 0) => { if (t >> 4 === last) for (const r of [Q, N, R, B]) out.push(pack(s, t, r)); else out.push(pack(s, t, 0, k)); }, t = s + 16 * me;
          if (!b[t] && (!captures || t >> 4 === last)) { go(t); if (s >> 4 === (me > 0 ? 1 : 6) && !b[t + 16 * me]) out.push(pack(s, t + 16 * me, 0, DOUBLE)); }
          for (const d of [t - 1, t + 1]) if (!(d & 0x88)) { if (b[d] * me < 0) go(d); else if (d === this.ep) out.push(pack(s, d, 0, PASSING)); }
        } else if (p === N || p === K) {
          for (const d of p === N ? LEAPS : ALL) { const t = s + d; if (!(t & 0x88) && (b[t] * me < 0 || !captures && !b[t])) out.push(pack(s, t)); }
          if (p === K && !captures) { const c = me > 0 ? this.castle : this.castle >> 2; if (c & 1 && !b[s + 1] && !b[s + 2] && !this.hit(s, -me) && !this.hit(s + 1, -me)) out.push(pack(s, s + 2, 0, CASTLE)); if (c & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.hit(s, -me) && !this.hit(s - 1, -me)) out.push(pack(s, s - 2, 0, CASTLE)); }
        } else for (const d of RAYS[p]) for (let t = s + d; !(t & 0x88); t += d) { const q = b[t] * me; if (q > 0) break; if (q < 0 || !captures) out.push(pack(s, t)); if (q) break; }
      }
      return out;
    }
    /** Plays a move; false, and everything as before, if it leaves the own king in danger. */
    play(m) {
      const b = this.b, me = this.turn, s = from(m), t = to(m), k = kind(m), p = b[s]; let eaten = b[t];
      const was = {m, eaten, castle: this.castle, ep: this.ep, half: this.half, a: this.a, z: this.z}; this.put(s, 0); if (eaten) this.put(t, 0); this.put(t, rises(m) ? rises(m) * me : p);
      if (k === PASSING) { eaten = was.eaten = b[t - 16 * me]; this.put(t - 16 * me, 0); } else if (k === CASTLE) { const [x, y] = t > s ? [s + 3, s + 1] : [s - 4, s - 1]; this.put(x, 0); this.put(y, R * me); }
      if (this.ep >= 0) { this.a ^= EA[this.ep]; this.z ^= EB[this.ep]; this.ep = -1; }
      if (k === DOUBLE && (!(t + 1 & 0x88) && b[t + 1] === -P * me || !(t - 1 & 0x88) && b[t - 1] === -P * me)) { this.ep = t - 16 * me; this.a ^= EA[this.ep]; this.z ^= EB[this.ep]; }
      const c = this.castle & KEEP[s] & KEEP[t]; if (c !== this.castle) { this.a ^= CA[this.castle] ^ CA[c]; this.z ^= CB[this.castle] ^ CB[c]; this.castle = c; }
      this.half = eaten || p === P * me ? 0 : this.half + 1; this.turn = -me; this.a ^= SA; this.z ^= SB; this.past.push(was); if (this.check(me)) { this.back(); return false; } return true;
    }
    back() {
      const w = this.past.pop(), b = this.b, me = this.turn = -this.turn, s = from(w.m), t = to(w.m), k = kind(w.m), p = rises(w.m) ? P * me : b[t]; b[t] = k === PASSING ? 0 : w.eaten; b[s] = p; if (k === PASSING) b[t - 16 * me] = w.eaten; if (p === K * me) this.kings[me > 0 ? 0 : 1] = s;
      if (k === CASTLE) { const [x, y] = t > s ? [s + 3, s + 1] : [s - 4, s - 1]; b[y] = 0; b[x] = R * me; } this.castle = w.castle; this.ep = w.ep; this.half = w.half; this.a = w.a; this.z = w.z;
    }
    /** A turn without a move, only for the search. */
    pass() { this.past.push({m: 0, ep: this.ep, half: this.half, a: this.a, z: this.z, pass: true}); if (this.ep >= 0) { this.a ^= EA[this.ep]; this.z ^= EB[this.ep]; this.ep = -1; } this.half = 0; this.turn = -this.turn; this.a ^= SA; this.z ^= SB; }
    unpass() { const w = this.past.pop(); this.turn = -this.turn; this.ep = w.ep; this.half = w.half; this.a = w.a; this.z = w.z; }
    legal() { return this.moves().filter(m => this.play(m) && (this.back(), true)); }
    /** How often this position has been on the board, now included. */
    seen() { let n = 1; for (let i = this.past.length - 2; i >= 0 && i >= this.past.length - this.half; i -= 2) if (this.past[i].a === this.a && this.past[i].z === this.z) n++; return n; }
    /** Nobody can give mate any more: bare kings, one knight or bishop, or only bishops on squares of one colour. */
    bare() { let knights = 0, light = 0, dark = 0; for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = Math.abs(this.b[s]); if (p === P || p === R || p === Q) return false; if (p === N) knights++; else if (p === B) (s >> 4) + s & 1 ? light++ : dark++; } return knights + light + dark < 2 || !knights && (!light || !dark); }
    /** '' while the game goes on, or how it has ended: mate, stalemate, thrice, fifty, bare. */
    over() { if (!this.legal().length) return this.check() ? 'mate' : 'stalemate'; return this.bare() ? 'bare' : this.seen() > 2 ? 'thrice' : this.half >= 100 ? 'fifty' : ''; }
    /** As chess players write it, before the move is played. */
    write(m, letters = LETTER) {
      const s = from(m), t = to(m), p = Math.abs(this.b[s]); let o;
      if (kind(m) === CASTLE) o = t > s ? 'O-O' : 'O-O-O'; else {
        const eats = this.b[t] || kind(m) === PASSING; if (p === P) o = eats ? name(s)[0] : ''; else { const like = this.legal().filter(x => to(x) === t && from(x) !== s && this.b[from(x)] === this.b[s]); o = letters[p] + (!like.length ? '' : like.every(x => (from(x) & 7) !== (s & 7)) ? name(s)[0] : like.every(x => from(x) >> 4 !== s >> 4) ? name(s)[1] : name(s)); }
        o += (eats ? 'x' : '') + name(t) + (rises(m) ? '=' + letters[rises(m)] : '');
      }
      this.play(m); if (this.check()) o += this.legal().length ? '+' : '#'; this.back(); return o;
    }
  }

  // ---------------------------------------------------------------- the opponent
  const WORTH = [0, 100, 320, 330, 500, 900, 0], MATE = 30000;
  // where each piece likes to stand, seen from White, the eighth rank first
  const SPOT = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 22, 22, 0, 0, 0, 5, -5, -10, 2, 2, -10, -5, 5, 5, 10, 10, -22, -22, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 8, 0, 0, 0, 0, 8, -10, -20, -10, -14, -10, -10, -14, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 4, 8, 8, 4, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, -8, -8, 0, 20, 20, 20, 30, 12, 0, 0, 10, 32, 20]];
  const LATE = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
  const FREE = [0, 0, 8, 14, 26, 48, 85, 0], columns = [new Int8Array(10), new Int8Array(10)], ranks = [new Int8Array(10), new Int8Array(10)], far = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
  /** How good the position is for the side that is to move, in hundredths of a pawn. */
  function value(g) {
    const b = g.b, [wp, bp] = columns, [wr, br] = ranks; let score = 0, mid = 0, end = 0, heavy = 0, white = 0, black = 0, wb = 0, bb = 0, pawns = 0; wp.fill(0); bp.fill(0); wr.fill(9); br.fill(-1);
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (p === P) { const f = (s & 7) + 1; wp[f]++; if (s >> 4 < wr[f]) wr[f] = s >> 4; } else if (p === -P) { const f = (s & 7) + 1; bp[f]++; if (s >> 4 > br[f]) br[f] = s >> 4; } }
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; } const p = b[s]; if (!p) continue; const q = p > 0 ? p : -p, me = p > 0 ? 1 : -1, r = s >> 4, f = s & 7, i = (p > 0 ? 7 - r : r) * 8 + f; let v = WORTH[q];
      if (q === K) { mid += me * SPOT[K][i]; end += me * LATE[i]; const own = p > 0 ? wp : bp, up = s + 16 * me; if (f < 3 || f > 4) for (const d of [-1, 0, 1]) { const t = up + d; if (!(t & 0x88)) mid += me * (b[t] === P * me ? 9 : 0); if (!own[f + 1 + d]) mid -= me * 12; } continue; }
      v += SPOT[q][i]; if (me > 0) white += WORTH[q]; else black += WORTH[q];
      if (q === P) {
        pawns++; const own = p > 0 ? wp : bp; if (own[f + 1] > 1) v -= 9; if (!own[f] && !own[f + 2]) v -= 13;
        if (p > 0 ? r >= Math.max(br[f], br[f + 1], br[f + 2]) : r <= Math.min(wr[f], wr[f + 1], wr[f + 2])) v += FREE[p > 0 ? r : 7 - r];
      } else {
        heavy += q === Q ? 4 : q === R ? 2 : 1; if (q === B) p > 0 ? wb++ : bb++; if (q === R) v += !wp[f + 1] && !bp[f + 1] ? 20 : !(p > 0 ? wp : bp)[f + 1] ? 10 : 0;
        if (q !== N) { let n = 0; for (const d of RAYS[q]) for (let t = s + d; !(t & 0x88); t += d) { n++; if (b[t]) break; } v += q === Q ? n : q === R ? n * 2 : n * 4 - 12; }
      }
      score += me * v;
    }
    if (wb > 1) score += 30; if (bb > 1) score -= 30; const k = Math.min(1, heavy / 24); score += mid * k + end * (1 - k);
    // with nothing left to lose the weaker king is driven to the edge
    if (!pawns || heavy < 6) { const lead = white - black, [wk, bk] = g.kings; if (Math.abs(lead) > 350 && Math.min(white, black) < 400) { const lost = lead > 0 ? bk : wk, edge = Math.max(3 - (lost >> 4), (lost >> 4) - 4) + Math.max(3 - (lost & 7), (lost & 7) - 4); score += Math.sign(lead) * (edge * 12 + (7 - far(wk, bk)) * 8); } }
    return Math.round(score) * g.turn;
  }
  const SIZE = 1 << 17, memory = {a: new Int32Array(SIZE), z: new Int32Array(SIZE), m: new Int32Array(SIZE), v: new Int16Array(SIZE), d: new Int8Array(SIZE), k: new Int8Array(SIZE)};
  class Late extends Error {}
  function thinker(g, deadline) {
    const good = new Int32Array(128 * 128), killers = Array.from({length: 80}, () => [0, 0]); let nodes = 0;
    const order = (list, first, ply) => { const b = g.b, [x, y] = killers[ply], mark = m => m === first ? 1e9 : b[to(m)] || kind(m) === PASSING ? 1e8 + Math.abs(b[to(m)] || 1) * 100 - Math.abs(b[from(m)]) + rises(m) * 50 : rises(m) === Q ? 9e7 : m === x ? 8e7 : m === y ? 7e7 : good[from(m) * 128 + to(m)]; const s = list.map(m => [mark(m), m]); s.sort((p, q) => q[0] - p[0]); return s.map(p => p[1]); };
    const tick = () => { if (!(++nodes & 1023) && performance.now() > deadline) throw new Late(); };
    /** Only what is eaten or threatened with mate is looked at further, until the board is quiet. */
    function quiet(lo, hi, ply) {
      tick(); const danger = ply < 60 && g.check(); let best = -MATE + ply; if (!danger) { best = value(g); if (best >= hi) return best; if (best > lo) lo = best; }
      for (const m of order(g.moves(!danger), 0, ply < 79 ? ply : 79)) { if (!danger && !rises(m) && best + WORTH[Math.abs(g.b[to(m)]) || 1] + 200 < lo) continue; if (!g.play(m)) continue; const v = -quiet(-hi, -lo, ply + 1); g.back(); if (v > best) { best = v; if (v > lo) lo = v; if (v >= hi) break; } }
      return best;
    }
    function search(depth, lo, hi, ply, passed) {
      if (ply && (g.half >= 100 || g.seen() > 1 || g.bare())) return 0; const danger = g.check(); if (danger) depth++; if (depth <= 0 || ply > 58) return quiet(lo, hi, ply); tick();
      const at = (g.a ^ g.z * 31) & SIZE - 1, M = memory; let first = 0; if (M.a[at] === g.a && M.z[at] === g.z && M.k[at]) { first = M.m[at]; if (ply && M.d[at] >= depth) { const v = M.v[at], k = M.k[at]; if (k === 1 || k === 2 && v >= hi || k === 3 && v <= lo) return v; } }
      if (!passed && ply && !danger && depth > 2 && hi < MATE - 200 && g.b.some((p, s) => !(s & 0x88) && p * g.turn > P && p * g.turn < K)) { g.pass(); const v = -search(depth - 3, -hi, -hi + 1, ply + 1, true); g.unpass(); if (v >= hi) return hi; }
      const start = lo; let best = -MATE * 2, choice = 0, n = 0;
      for (const m of order(g.moves(), first, ply)) {
        const calm = !g.b[to(m)] && !rises(m) && kind(m) !== PASSING; if (!g.play(m)) continue; n++; let v;
        if (n === 1) v = -search(depth - 1, -hi, -lo, ply + 1); else { const less = calm && n > 4 && depth > 2 && !danger && !g.check() ? 1 : 0; v = -search(depth - 1 - less, -lo - 1, -lo, ply + 1); if (v > lo && (less || v < hi)) v = -search(depth - 1, -hi, -lo, ply + 1); } g.back();
        if (v > best) { best = v; choice = m; } if (v > lo) lo = v; if (lo >= hi) { if (calm) { const k = killers[ply]; if (k[0] !== m) { k[1] = k[0]; k[0] = m; } good[from(m) * 128 + to(m)] += depth * depth; } break; }
      }
      if (!n) return danger ? -MATE + ply : 0; if (Math.abs(best) < MATE - 200) { M.a[at] = g.a; M.z[at] = g.z; M.m[at] = choice; M.v[at] = best; M.d[at] = depth; M.k[at] = best >= hi ? 2 : best > start ? 1 : 3; } return best;
    }
    return {search, order, nodes: () => nodes};
  }
  /** Six strengths: how many moves ahead, for how long, how wide of the mark the eye may be, and how often the hand simply takes a piece. */
  const STRENGTH = [{depth: 1, time: 300, slip: 320, blind: .35}, {depth: 1, time: 300, slip: 140, blind: .12}, {depth: 2, time: 500, slip: 70, blind: .04}, {depth: 3, time: 900, slip: 30, blind: 0}, {depth: 5, time: 1200, slip: 10, blind: 0}, {depth: 30, time: 2400, slip: 0, blind: 0}];
  const nap = () => new Promise(r => setTimeout(r));
  /** What the opponent plays. It lets the page breathe between the moves it looks at; `gone()` tells it that nobody is waiting any more. */
  async function think(g, level, {random = Math.random, gone = () => false} = {}) {
    const s = STRENGTH[level - 1], legal = g.legal(); if (legal.length < 2) return legal[0] || 0; if (random() < s.blind) return legal[Math.floor(random() * legal.length)];
    const early = g.past.length < 8 ? 24 : 0, off = new Map(legal.map(m => [m, (random() * 2 - 1) * Math.max(s.slip, early)])), width = 2 * Math.max(s.slip, early), t0 = performance.now(), T = thinker(g, t0 + s.time); if (level < 6) memory.k.fill(0); let list = T.order(legal, 0, 0), choice = list[0], rest = performance.now(); const depth0 = g.past.length;
    try {
      for (let d = 1; d <= s.depth; d++) {
        let best = -MATE * 2, pick = 0, chosen = -MATE * 2; const marks = new Map();
        for (const m of list) {
          g.play(m); let v; const lo = best - width - 1; v = -T.search(d - 1, -MATE * 2, -lo, 1); g.back(); marks.set(m, v); if (v > best) best = v;
          const w = v + (Math.abs(v) < MATE - 200 ? off.get(m) : 0); if (v > lo && w > chosen) { chosen = w; pick = m; if (d > 1) choice = m; }
          if (performance.now() - rest > 40) { await nap(); if (gone()) return 0; rest = performance.now(); }
        }
        choice = pick; list = [...list].sort((x, y) => (y === pick) - (x === pick) || marks.get(y) - marks.get(x)); if (best > MATE - 200 || performance.now() - t0 > s.time * .6) break;
      }
    } catch (e) { // the time is up in the middle of a line: every move of it is taken back, in order
      if (!(e instanceof Late)) throw e; while (g.past.length > depth0) g.past[g.past.length - 1].pass ? g.unpass() : g.back(); }
    return choice;
  }

  // ---------------------------------------------------------------- the board on the page
  const FOOT = '<path d="M9.500 39.500h26v-3q0-2.500-3.500-3h-19q-3.500.5-3.500 3z"/>', SHAPE = [null,
    '<path d="M15 34q5-4 4.500-11.500h6Q25 30 30 34z"/><path d="M16 20.500h13v2.800H16z"/><circle cx="22.500" cy="14.500" r="6"/>',
    '<path d="M13.500 34c0-8 8.500-9.500 8.500-15-3 .8-4.800 4-8 4.800-2.400.5-4.300-2-3-4.500l5.800-8.300-.3-5 4.500 3C30.500 9.500 34 18 32.500 34z"/><path class="in" d="M24 12.500q5.500 3 5 14"/><circle class="dot" cx="18.800" cy="14.800" r="1.300"/>',
    '<path d="M15.500 34l3-7.500q-4-2-4-6.500c0-5 4-8.500 8-11.500 4 3 8 6.500 8 11.500q0 4.500-4 6.500l3 7.500z"/><circle cx="22.500" cy="7" r="2.600"/><path class="in" d="M22.500 14.500v8M19 18h7M17.500 27h10"/>',
    '<path d="M12 8.500h5v3.500h3.300V8.500h4.400V12H28V8.500h5V17l-3 2.500v10.500l2 4H13l2-4V19.500L12 17z"/><path class="in" d="M14.500 19.700h16M14.500 29.500h16"/>',
    '<path d="M14 34l1-4.500L10.500 15l6 7L17 10.500 22.500 21 28 10.500l.5 11.500 6-7L30 29.500l1 4.500z"/><circle cx="9.800" cy="13.300" r="2.400"/><circle cx="16.800" cy="8.800" r="2.400"/><circle cx="28.200" cy="8.800" r="2.400"/><circle cx="35.200" cy="13.300" r="2.400"/><path class="in" d="M15 29.500h15"/>',
    '<path class="cross" d="M22.500 4.500v9M18.800 7.800h7.400"/><path d="M14.500 34l1-4.500c0-4.500-5.500-6.500-5.500-12 0-6.500 8.500-7.500 12.500-3.500 4-4 12.500-3 12.500 3.500 0 5.500-5.500 7.500-5.500 12l1 4.500z"/><path class="in" d="M22.500 15v13.500M15.500 29.500h14"/>'];
  const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], picture = p => `<svg viewBox="0 0 45 45" class="${p > 0 ? 'w' : 'b'}" aria-hidden="true">${SHAPE[Math.abs(p)]}${FOOT}</svg>`, WRITTEN = '-PNBRQK';
  const nameOf = p => p > 0 ? ['', 'white pawn', 'white knight', 'white bishop', 'white rook', 'white queen', 'white king'][p] : ['', 'black pawn', 'black knight', 'black bishop', 'black rook', 'black queen', 'black king'][-p];
  const GRADES = ['', 'a beginner', 'a casual player', 'a keen player', 'a strong player', 'the champion of a club', 'a master'];
  const ENDS = {stalemate: 'Stalemate: nobody can move, and nobody wins.', thrice: 'The same position for the third time: a draw.', fifty: 'Fifty moves without a capture and without a pawn: a draw.', bare: 'Nobody has enough pieces left to win: a draw.'};
  /** page(root, {sound(name), keep(moves), done(result, how)}): result is 1 if the hero has won, 0 for a draw, -1 for a loss. */
  function page(root, {sound, keep, done}) {
    const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, find = id => root.querySelector('#' + id);
    const board = find('squares'), say = find('chesssay'), rise = find('chessrise'), sheet = find('chesslist'), taken = [find('chessup'), find('chessdown')], squares = []; let g = null, side = 1, level = 1, other = '', picked = -1, ends = '', turn = 0, written = [], from_ = -1;
    for (let i = 0; i < 64; i++) { const b = el('button'); b.onclick = () => tap(at(i)); b.onkeydown = e => { const d = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8}[e.key]; if (d && squares[i + d] && (Math.abs(d) > 1 || (i + d >> 3) === i >> 3)) { e.preventDefault(); squares[i + d].focus(); } }; squares.push(b); board.append(b); }
    const at = i => side > 0 ? (7 - (i >> 3)) * 16 + (i & 7) : (i >> 3) * 16 + 7 - (i & 7), place = s => side > 0 ? (7 - (s >> 4)) * 8 + (s & 7) : (s >> 4) * 8 + 7 - (s & 7);
    const mine = () => g && !ends && g.turn === side;
    function draw(moved) {
      const last = g.past.length ? g.past[g.past.length - 1].m : 0, goals = picked >= 0 ? g.legal().filter(m => from(m) === picked).map(to) : [], danger = g.check() ? g.kings[g.turn > 0 ? 0 : 1] : -1;
      squares.forEach((b, i) => {
        const s = at(i), p = g.b[s], goal = goals.includes(s); b.className = ((s >> 4) + s & 1 ? 'lit' : 'dim') + (s === picked ? ' on' : '') + (last && (s === from(last) || s === to(last)) ? ' last' : '') + (s === danger ? ' danger' : '') + (goal ? p ? ' eat' : ' goal' : '');
        b.innerHTML = p ? picture(p) : ''; if (i > 55) b.append(el('i', {className: 'file', textContent: name(s)[0]})); if (!(i & 7)) b.append(el('i', {className: 'rank', textContent: name(s)[1]}));
        b.ariaLabel = `${name(s)}${p ? ', ' + nameOf(p) : ''}${goal ? ', possible' : ''}`;
      });
      if (moved) slide(moved);
      for (const [k, box] of taken.entries()) { const who = k ? side : -side, n = [0, 8, 2, 2, 2, 1, 1]; for (let s = 0; s < 120; s++) if (!(s & 0x88) && g.b[s] * who < 0) n[Math.abs(g.b[s])]--; box.innerHTML = [5, 4, 3, 2, 1].map(p => picture(-who * p).repeat(Math.max(0, n[p]))).join(''); }
      sheet.textContent = written.map((w, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + w).join(' '); sheet.scrollLeft = sheet.scrollWidth;
    }
    /** The piece glides from where it was. */
    function slide(m) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; for (const [a, b] of [[from(m), to(m)], ...(kind(m) === CASTLE ? [to(m) > from(m) ? [from(m) + 3, from(m) + 1] : [from(m) - 4, from(m) - 1]] : [])]) { const i = place(a), j = place(b), svg = squares[j].querySelector('svg'); svg?.animate([{transform: `translate(${((i & 7) - (j & 7)) * 100}%,${((i >> 3) - (j >> 3)) * 100}%)`}, {transform: 'none'}], {duration: 220, easing: 'ease-out'}); } }
    function tell() { say.textContent = ends ? '' : mine() ? (g.check() ? 'Check! ' : '') + (g.past.length < 2 ? `Your move. You have the ${side > 0 ? 'white' : 'black'} pieces.` : 'Your move.') : `${other} is thinking.`; }
    function tap(s) {
      if (!mine()) return; rise.hidden = true; const p = g.b[s] * side, m = picked >= 0 ? g.legal().filter(m => from(m) === picked && to(m) === s) : [];
      if (m.length > 1) { rise.hidden = false; rise.replaceChildren(...m.map(x => { const b = el('button', {ariaLabel: NAMES[rises(x)], innerHTML: picture(rises(x) * side)}); b.onclick = () => { rise.hidden = true; move(x); }; return b; })); say.textContent = 'What should the pawn become?'; rise.firstChild.focus(); return; }
      if (m.length) return move(m[0]); picked = p > 0 && s !== picked ? s : -1; if (picked >= 0 && !g.legal().some(m => from(m) === s)) say.textContent = g.check() ? 'Your king is in check, and this piece cannot help.' : 'This piece cannot move now.'; else tell(); draw();
    }
    function move(m) {
      picked = -1; const eaten = g.b[to(m)] || kind(m) === PASSING; written.push(g.write(m, WRITTEN)); g.play(m); ends = g.over(); sound(eaten ? 'parry' : 'page'); draw(m); tell(); keep(g.past.map(x => x.m));
      if (ends) return finish(ends === 'mate' ? (g.turn === side ? -1 : 1) : 0, ends === 'mate' ? '' : ENDS[ends]); if (g.turn !== side) reply();
    }
    async function reply() {
      const now = ++turn, since = performance.now(); await new Promise(r => setTimeout(r, 260)); if (now !== turn) return; const m = await think(g, level, {gone: () => now !== turn}); if (now !== turn || !m) return;
      const wait = 650 - (performance.now() - since); if (wait > 0) await new Promise(r => setTimeout(r, wait)); if (now === turn) move(m);
    }
    function finish(result, how) { turn++; ends ||= 'given up'; picked = -1; rise.hidden = true; draw(); done(result, how); }
    return {
      /** Sets up the pieces, or the game as it was left. */
      open(o) { g = new Board(); side = o.side; level = o.level; other = o.name; picked = -1; ends = ''; written = []; turn++; rise.hidden = true; for (const m of o.moves || []) { const w = g.legal().includes(m) && g.write(m, WRITTEN); if (!w) break; written.push(w); g.play(m); } ends = g.over(); board.setAttribute('aria-label', `The chessboard. You play ${side > 0 ? 'white' : 'black'}.`); draw(); tell(); if (!ends && g.turn !== side) reply(); },
      close() { turn++; }, giveUp() { if (!ends) finish(-1, 'You lay your king on its side.'); }, get running() { return !!g && !ends; }, get board() { return g; }, get grade() { return GRADES[level]; }, tap, move, think: () => think(g, 4)
    };
  }

  // ---------------------------------------------------------------- the people who play: where the table stands [x, z, turn], who sits there, and what they say
  const player = (id, name, at, look, hello, loses, wins) => ({id: 'chess_' + id, name, at, look, hello, loses, wins});
  const PLAYERS = {
    town: [
      player('barber', 'Feliciano, the barber', [14.4, 4.2, Math.PI], {gown: '#f4efe2', stole: '#c8322a', skin: '#8a5434', hair: '#17110d', style: 'slick', moustache: true}, 'Sit down. I play while I wait for beards. Some days a saint sits on my shoulder, and some days only a fly.', 'Well played. I wanted to shave somebody today, and now it was me.', 'Mate. A clean cut, if I may say so.'),
      player('eulalia', 'Dona Eulália, who is ninety', [8.8, 12.8, Math.PI], {gown: '#4a3a6a', stole: '#e9dcc0', skin: '#c99872', hair: '#f1ede2', style: 'bun', glasses: true, size: .92}, 'A sea captain taught me, until he had had enough of losing. Some days I remember everything, and some days I only remember the captain.', 'You have beaten an old woman. I hope you are proud of it. I would be.', 'Mate, my dear. You may cry. The captain did.')],
    village: [player('jeronimo', 'Jerônimo, who carves the pieces', [-20.2, -5.6, 0], {gown: '#7a5a3a', stole: '#3f7a4a', skin: '#5b3520', hair: '#b8b2a6', style: 'short', beard: '#b8b2a6', hat: 'straw'}, 'I carved them all myself. The horse was going to be a goat. How I play depends on the knife, and the knife depends on the day.', 'You have won, and you have not broken anything. That does not happen often here.', 'Mate. It was the goat that did it.')],
    school: [
      player('hipolito', 'Hipólito, who waits for his library books', [-24.2, -4.4, 0], {gown: '#2f4a6a', stole: '#e0ab3a', skin: '#e0b08a', hair: '#7a4a26', style: 'wild', glasses: true}, 'The library sends my book in an hour. It has said so since March. Some days I have read about chess, and some days only about fish.', 'I shall look that up as soon as the book comes.', 'Mate. Chapter four. I did have that one.'),
      player('violeta', 'Violeta, who studies combinatorics', [-18.6, 7.6, Math.PI], {gown: '#2f8f58', stole: '#ffd24a', skin: '#5b3520', style: 'wrap', wrap: '#7a4ac0', beads: true}, 'There are more games of chess than grains of sand. I know some of them. Whether today’s is one of those, we shall both find out.', 'So that is one of the games in which I lose. I had wondered which.', 'Mate! There was exactly one way, and I had counted it.')],
    india: [player('ammini', 'Ammini, who plays under the palms', [-42.1, -4, 0], {gown: '#c9772a', stole: '#ffd24a', skin: '#7a4a2c', hair: '#17100c', style: 'bun', beads: true}, 'The game was born in this country. That is a great help on the days when I am awake.', 'My grandmother would have seen it. She sees everything. She is behind that palm.', 'Shah mat. And you said nothing for ten moves. You are well brought up.')],
    china: [player('qiu', 'Old Master Qiu', [-40.6, -2.4, 0], {gown: '#4f6a5a', stole: '#c9b27a', skin: '#dcb48e', hair: '#e9e5da', style: 'bald', beard: '#e9e5da', long: true}, 'Our board has a river in the middle. Yours has none, so everybody arrives too early. Some days I like that.', 'Without a river there is nowhere to swim to. You win.', 'Your king cannot move any more. Drink your tea. That still works.')],
    japan: [player('hisa', 'Hisa, who prefers shōgi', [-38, -2.6, 0], {gown: '#a83a5a', stole: '#f3e2bc', skin: '#ecc9a6', hair: '#14100e', style: 'bun'}, 'With us a captured piece changes sides and comes back. Yours have to stay in the box. How sad. Some days that puts me off completely.', 'If I could put your queen back on the board on my side, this would look very different.', 'Mate. Please bow to the board. It has worked too.')],
    egypt: [player('rashida', 'Rashida, who likes her coffee strong', [-25.4, 4.2, Math.PI], {gown: '#24508a', stole: '#e0ab3a', skin: '#b97f58', style: 'veil', wrap: '#e8dcc0'}, 'There is an older game in the tombs, with thirty squares. Nobody knows the rules, so I always win it. This one depends on the coffee.', 'That was the coffee. I shall speak to Nafisa.', 'Mate. That was the coffee.')],
    europe: [player('ehrlich', 'Doctor Ehrlich, who waits for a chair', [-40, -2.6, 0], {gown: '#3a2f4a', stole: '#8f8b93', skin: '#f0c4aa', hair: '#8f8b93', style: 'wild', glasses: true}, 'I have waited eleven years for a professor’s chair. Until then, this stool. My play changes from day to day. So does my supper.', 'I shall publish this defeat. I need publications.', 'Mate. At last something that I have finished.')],
    usa: [player('hannah', 'Hannah Coffin, a whaler’s widow', [-25.6, 4.2, Math.PI], {gown: '#2f3f5a', stole: '#f4efe2', skin: '#f0c4aa', hair: '#c9a06a', style: 'bun'}, 'He was at sea for three years at a time, and I played both sides. One of them was not very good. I never know which one will sit down.', 'That was the other one. She never looks into the corners.', 'Mate. I have seen worse weather than you.')],
    africa: [player('ibrahima', 'Ibrahima, who is between two caravans', [-30.8, -4, 0], {gown: '#f7f1df', stole: '#2f6f8a', skin: '#4f2f1d', hair: '#3f6fae', style: 'wrap', wrap: '#3f6fae'}, 'A caravan needs forty days. A game needs less, if you hurry. Some days I think like a scholar, and some days like his camel.', 'That was the camel. I apologise for the camel.', 'Mate. That was the scholar. The camel sends its regards.')],
    greece: [player('kostis', 'Kostis, who has the moustache', [-30.6, -4, 0], {gown: '#f3ead6', stole: '#1f5fa8', skin: '#c99872', hair: '#2a1710', style: 'curly', moustache: true}, 'Board games were invented outside Troy, because the siege took ten years. We shall be quicker. Whether I am good today, ask the wind.', 'At Troy they would have sung about this. In the taverna they will only laugh.', 'Mate. Now you know how Hector felt.')],
    russia: [player('matvei', 'Grandfather Matvei', [-36.2, 4.2, Math.PI], {gown: '#5a4a3a', stole: '#8a2f3a', skin: '#e2b592', hair: '#d8d0c4', style: 'short', beard: '#d8d0c4', long: true, hat: 'fur', wide: 1.15}, 'The winter has six months, and I have one board. Some days my head is clear, and some days I have a toothache. I do not say which.', 'That was the tooth. No, I take that back. That was you.', 'Mate. The loser puts wood on the fire. So it is written somewhere.')],
    mesopotamia: [player('daoud', 'Daoud, who digs in the shade', [-31.4, -4, 0], {gown: '#3f6f8a', stole: '#e8dcc0', skin: '#a9714a', hair: '#20130d', style: 'cap', beard: '#20130d'}, 'We have found a board game from before the flood, without the rules. For this one there are rules. I have read them, though not to the end.', 'One day somebody will dig up this board and write: here sat a good loser.', 'Mate. I shall write it down on clay, so that it lasts.')],
    england: [player('edmund', 'Edmund Fairley, a diver on his day off', [10, 7.2, Math.PI], {gown: '#23304a', stole: '#c8502f', skin: '#f0c4aa', hair: '#b5622c', style: 'short', beard: '#b5622c'}, 'At the bottom of the sea one has the time, but no board. Up here it is the other way round. I play as the tide allows.', 'Down there nobody has ever beaten me.', 'Mate. I am sorry. It was the pressure.')]};
  const AGAIN = ['Another game? I do not feel the same as last time.', 'Sit down. Today I may be somebody else entirely.', 'I have slept since then. That changes everything, or nothing.'], WAITING = ['Your game is still standing here. I have not touched it. I have only looked.', 'It is still your game. The pieces have been very patient.'], DRAWN = 'A draw. Nobody has lost, and nobody has to explain anything.', GIVEN = 'You lay your king on its side so gently. Until next time.';
  /** The table with the board on it, a stool on the hero's side, and a box for what has been taken. The opponent sits at -z before it is turned. */
  function table(land, [x, z, turn]) {
    const T = THREE, {piece, join, box, rod, ball, cone} = Art, WOOD = '#8a5a33', DARK = '#5a3420', L = [piece(box(1.24, .08, 1.24), WOOD, [0, .74, 0]), piece(rod(.09, .13, .7, 8), DARK, [0, .36, 0]), piece(box(.8, .07, .16), DARK, [0, .04, 0]), piece(box(.16, .07, .8), DARK, [0, .04, 0]), piece(box(1, .05, 1), DARK, [0, .8, 0]), piece(rod(.27, .24, .08, 10), WOOD, [0, .46, 1.14]), ...[0, 1, 2].map(i => piece(rod(.03, .04, .44, 5), DARK, [Math.sin(i * 2.1) * .17, .22, 1.14 + Math.cos(i * 2.1) * .17]))];
    for (let i = 0; i < 64; i++) L.push(piece(box(.11, .02, .11), (i >> 3) + i & 1 ? '#3f5fae' : '#f3ecd8', [((i & 7) - 3.5) * .113, .832, ((i >> 3) - 3.5) * .113]));
    const man = (f, r, white, tall) => { const c = white ? '#fffaf0' : '#241d4d', X = (f - 3.5) * .113, Z = (r - 3.5) * .113; return [piece(cone(.042, tall, 6), c, [X, .842 + tall / 2, Z]), piece(ball(.024, 0), c, [X, .842 + tall, Z])]; };
    for (let f = 0; f < 8; f++) { if (f !== 3) L.push(...man(f, 1, false, .09)); if (f !== 4) L.push(...man(f, 6, true, .09)); const h = [.12, .15, .17, .21, .23, .17, .15, .12][f]; L.push(...man(f, 0, false, h), ...man(f, 7, true, h)); } L.push(...man(3, 3, false, .09), ...man(4, 4, true, .09));
    const g = new T.Group(); g.add(new T.Mesh(join(L), new T.MeshLambertMaterial({vertexColors: true, flatShading: true}))); g.position.set(x, land.ground(x, z), z); g.rotation.y = turn; land.group.add(g); const s = Math.sin(turn), c = Math.cos(turn), put = (d, r) => land.solids.push({x: x + d * s, z: z + d * c, r}); put(0, .72); put(-.95, .4); return {x: x - .98 * s, z: z - .98 * c, to: [x, z]};
  }
  return {Board, think, value, page, table, PLAYERS, AGAIN, WAITING, DRAWN, GIVEN, STRENGTH, GRADES, picture, from, to, rises, name};
})();
if (typeof module !== 'undefined') module.exports = Chess;
