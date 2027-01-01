// The calculator in the book. It keeps fractions, roots, π and e exact, because that is how the answers are written,
// and shows the decimals beside them. Calc.work(text) does the sums; Calc.page(…) is the page with the keys.
const Calc = (() => {
  class Slip extends Error {}
  const slip = s => { throw new Slip(s); }, big = x => x < 0n ? -x : x, gcd = (a, b) => { a = big(a); b = big(b); while (b) [a, b] = [b, a % b]; return a; };
  const bits = n => big(n).toString(16).length * 4, BIG = 120000;

  // ---------------------------------------------------------------- fractions: [numerator, denominator]
  const Q = (n, d = 1n) => { if (!d) slip("Não dá para dividir por zero."); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
  const add = (a, b) => Q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), mul = (a, b) => Q(a[0] * b[0], a[1] * b[1]), O = [0n, 1n], I = [1n, 1n], same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const near = ([n, d]) => { const k = Math.max(0, bits(n) - 900, bits(d) - 900); return k ? shifted(n, d) : Number(n) / Number(d); };
  const shifted = (n, d) => { const k = bits(n) - bits(d), m = k > 0 ? Number((n << 80n) / (d << BigInt(k))) : Number((n << BigInt(80 - k)) / d); return m / 2 ** 80 * 2 ** k; };
  const size = n => { const s = big(n).toString(); return Math.log10(+('0.' + s.slice(0, 17))) + s.length; };

  // ---------------------------------------------------------------- exact numbers: sums of q·√r·π^p·e^x. What does not fit is {v}, a decimal.
  const key = t => `${t.r}|${t.p.join('/')}|${t.x.join('/')}`, term = (q, r = 1n, p = O, x = O) => ({q, r, p, x});
  const exact = ts => { const m = new Map(); for (const t of ts) { const k = key(t), o = m.get(k); m.set(k, o ? {...t, q: add(o.q, t.q)} : t); } const a = [...m.values()].filter(t => t.q[0]); return a.length > 12 ? {v: a.reduce((s, t) => s + worth(t), 0)} : {t: a}; };
  const worth = t => near(t.q) * Math.sqrt(Number(t.r)) * Math.PI ** near(t.p) * Math.E ** near(t.x);
  const val = a => a.t ? a.t.reduce((s, t) => s + worth(t), 0) : a.v;
  const rough = v => Number.isNaN(v) ? slip("Isso não é um número real.") : Number.isFinite(v) ? {v} : slip("Esse número é grande demais para esta máquina.");
  const one = (q, ...r) => exact([term(q, ...r)]), whole = n => one([BigInt(n), 1n]);
  const ratio = a => a.t && (!a.t.length ? O : a.t.length === 1 && a.t[0].r === 1n && !a.t[0].p[0] && !a.t[0].x[0] ? a.t[0].q : null) || null, int = a => { const q = ratio(a); return q && q[1] === 1n ? q[0] : null; };
  const plus = (a, b) => a.t && b.t ? exact([...a.t, ...b.t]) : rough(val(a) + val(b));
  const scale = (a, q) => a.t ? exact(a.t.map(t => ({...t, q: mul(t.q, q)}))) : rough(a.v * near(q)), minus = a => scale(a, [-1n, 1n]);
  const times = (a, b) => {
    if (a.t && !a.t.length || b.t && !b.t.length) return {t: []}; if (!a.t || !b.t) return rough(val(a) * val(b));
    return exact(a.t.flatMap(s => b.t.map(t => { const g = gcd(s.r, t.r); return term(mul(mul(s.q, t.q), [g, 1n]), s.r / g * (t.r / g), add(s.p, t.p), add(s.x, t.x)); })));
  };
  const flip = a => {
    if (!a.t) return a.v ? rough(1 / a.v) : slip("Não dá para dividir por zero."); if (!a.t.length) slip("Não dá para dividir por zero.");
    const [s] = a.t, turned = term(Q(s.q[1], s.q[0] * s.r), s.r, [-s.p[0], s.p[1]], [-s.x[0], s.x[1]]); if (a.t.length === 1) return exact([turned]);
    if (a.t.some(t => !same(t.p, s.p) || !same(t.x, s.x))) return rough(1 / val(a));
    const b = times(a, exact([turned])), r = b.t.find(t => t.r !== 1n)?.r; let p = r; for (let d = 2n; d * d <= r && d < 9999n; d++) if (r % d === 0n) { p = d; break; } // one root after the other leaves the denominator
    const c = exact(b.t.map(t => t.r % p ? t : {...t, q: [-t.q[0], t.q[1]]})); return times(times(flip(times(b, c)), c), exact([turned]));
  };
  const over = (a, b) => times(a, flip(b));

  // ---------------------------------------------------------------- roots and powers
  /** n = s²·r with r as small as possible; null if that would take too long. */
  const square = n => { let s = 1n, r = 1n; for (let d = 2n; d * d <= n; d += d === 2n ? 1n : 2n) { if (d > 60000n) { const w = root(n, 2); return w * w === n ? [s * w, r] : null; } while (n % (d * d) === 0n) { n /= d * d; s *= d; } if (n % d === 0n) { n /= d; r *= d; } } return [s, r * n]; };
  const root = (n, k) => { if (n < 2n) return n; const K = BigInt(k); let x = 1n << BigInt(Math.ceil(n.toString(2).length / k)); for (;;) { const y = ((K - 1n) * x + n / x ** (K - 1n)) / K; if (y >= x) return x; x = y; } };
  const halfPower = ([n, d]) => { const s = square(n * d); return s && one(Q(s[0], d), s[1]); };
  const byInt = (a, n) => { if (n < 0n) return byInt(flip(a), -n); let r = whole(1); while (n) { if (n & 1n) r = times(r, a); n >>= 1n; if (n) a = times(a, a); } return r; };
  function power(a, b) {
    const q = ratio(b), A = val(a), B = val(b); if (!q) return a.t?.length === 1 && a.t[0].r === 1n && same(a.t[0].q, I) && !a.t[0].p[0] && same(a.t[0].x, I) && B === 0 ? whole(1) : A < 0 ? slip("Isso não é um número real.") : rough(A ** B);
    if (!q[0]) return whole(1); if (!a.t) return q[1] === 1n || A >= 0 ? rough(A ** B) : slip("Isso não é um número real."); if (!a.t.length) return q[0] < 0n ? slip("Não dá para dividir por zero.") : a;
    const s = a.t[0], n = big(q[0]); if (q[1] === 1n) { if (Number(n) * Math.max(...a.t.map(t => Math.max(bits(t.q[0]), bits(t.q[1])) - 3)) > BIG || a.t.length > 1 && n > 60n) return same(s.q, I) || a.t.length > 1 ? rough(A ** B) : slip("Esse número é grande demais para esta máquina."); return byInt(a, q[0]); }
    if (A < 0) return q[1] % 2n ? (m => q[0] % 2n ? minus(m) : m)(power(minus(a), b)) : slip("Isso não é um número real.");
    if (a.t.length === 1 && s.r === 1n && q[1] < 64n && n < 1000n && bits(s.q[0]) * Number(n) < 4000) {
      const k = Number(q[1]), u = root(s.q[0], k), w = root(s.q[1], k), c = u ** q[1] === s.q[0] && w ** q[1] === s.q[1] ? one([u, w]) : k === 2 ? halfPower(s.q) : null;
      if (c) return times(byInt(c, q[0]), one(I, 1n, mul(s.p, q), mul(s.x, q)));
    }
    return rough(A ** B);
  }
  const modPower = (b, n, m) => { let r = 1n % m; for (b %= m; n; n >>= 1n, b = b * b % m) if (n & 1n) r = r * b % m; return r; };
  const inverse = (a, m) => { let [r, s, u, v] = [m, (a % m + m) % m, 0n, 1n]; while (s) { const q = r / s; [r, s, u, v] = [s, r - q * s, v, u - q * v]; } return r === 1n ? (u % m + m) % m : slip(`${a} não tem inverso mod ${m}.`); };

  // ---------------------------------------------------------------- functions
  const sqrt = a => power(a, one([1n, 2n])), half = [1n, 2n], R = (n, d, r) => one([BigInt(n), BigInt(d)], BigInt(r));
  const SIN = [whole(0), plus(R(1, 4, 6), R(-1, 4, 2)), one(half), R(1, 2, 2), R(1, 2, 3), plus(R(1, 4, 6), R(1, 4, 2)), whole(1)];
  const sine = k => { k = (k % 24 + 24) % 24; return k > 12 ? minus(sine(k - 12)) : SIN[k > 6 ? 12 - k : k]; }, cosine = k => sine(k + 6);
  /** The angle in steps of π/12, if it is one of those. */
  const step = a => { if (!a.t) return null; if (!a.t.length) return 0; const s = a.t[0], q = mul(s.q, [12n, 1n]); return a.t.length === 1 && s.r === 1n && same(s.p, I) && !s.x[0] && q[1] === 1n ? Number(q[0] % 24n) : null; };
  const name = a => a.t && a.t.map(t => t.q.join('/') + '*' + key(t)).sort().join('+'), turn = k => one(Q(BigInt(k), 12n), 1n, I);
  const back = (f, from, to, g) => { const T = new Map(); for (let k = from; k <= to; k++) T.set(name(f(k)), k); return a => { const k = a.t && T.get(name(a)); return k !== undefined && k !== false && k !== null ? turn(k) : rough(g(val(a))); }; };
  const tangent = k => cosine(k).t.length ? over(sine(k), cosine(k)) : slip("A tangente não está definida aí.");
  const F = {
    sqrt, sin: a => { const k = step(a); return k === null ? rough(Math.sin(val(a))) : sine(k); }, cos: a => { const k = step(a); return k === null ? rough(Math.cos(val(a))) : cosine(k); }, tan: a => { const k = step(a); return k === null ? rough(Math.tan(val(a))) : tangent(k); },
    arcsin: back(sine, -6, 6, Math.asin), arccos: back(cosine, 0, 12, Math.acos), arctan: back(tangent, -5, 5, Math.atan), abs: a => val(a) < 0 ? minus(a) : a,
    ln: a => { const s = a.t?.[0]; if (val(a) <= 0) slip("Um logaritmo precisa de um número positivo."); return a.t?.length === 1 && same(s.q, I) && s.r === 1n && !s.p[0] ? one(s.x) : rough(Math.log(val(a))); },
    gcd: (...l) => ints(l).reduce((a, b) => times(whole(gcd(int(a), int(b))), whole(1))), lcm: (...l) => ints(l).reduce((a, b) => { const g = gcd(int(a), int(b)); return whole(g ? big(int(a) * int(b)) / g : 0n); }),
  };
  const ints = l => l.length < 2 ? slip("Dois números, por favor, com uma vírgula entre eles.") : l.map(a => int(a) === null ? slip("Isso precisa de números inteiros.") : a);
  const ALIAS = {'√': 'sqrt', root: 'sqrt', asin: 'arcsin', acos: 'arccos', atan: 'arctan', log: 'ln', tg: 'tan', sen: 'sin', arctg: 'arctan', arcsen: 'arcsin'}, INVERSE = {sin: 'arcsin', cos: 'arccos', tan: 'arctan'};
  const factorial = a => { const n = int(a); if (n === null || n < 0n) slip("O fatorial precisa de um número inteiro."); if (n > 2000n) slip("Esse número é grande demais para esta máquina."); let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return whole(r); };
  const choose = (a, b) => { const n = int(a); let k = int(b); if (n === null || k === null || n < 0n) slip("C precisa de números inteiros."); if (k < 0n || k > n) return whole(0); if (k > n - k) k = n - k; if (k > 2000n || bits(n) > 400) slip("Esse número é grande demais para esta máquina."); let r = 1n; for (let i = 1n; i <= k; i++) r = r * (n - k + i) / i; return whole(r); };
  function modulo(a, b) {
    const m = int(b); if (m === null || m < 1n) slip("Depois de mod vem um número inteiro positivo.");
    if (a.k === '^') { const e = int(run(a.b)), q = ratio(run(a.a)); if (e !== null && q) return whole(modPower(residue(e < 0n ? flip(one(q)) : one(q), m), big(e), m)); }
    return whole(residue(run(a), m));
  }
  const residue = (a, m) => { const q = ratio(a); if (!q) slip("mod precisa de números inteiros."); return ((q[0] * (q[1] === 1n ? 1n : inverse(q[1], m))) % m + m) % m; };

  // ---------------------------------------------------------------- reading what was typed
  const LEX = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|(arcsin|arccos|arctan|arcsen|arctg|asin|acos|atan|sqrt|root|sin|cos|tan|sen|tg|ln|log|abs|gcd|lcm|mod|ans|pi|C|e)|([-+−–*·×/÷:^!°(),√π²³]))/y;
  function read(text) {
    const T = []; LEX.lastIndex = 0; text = text.trim(); let p = 0, open = 0;
    while (LEX.lastIndex < text.length) { const at = LEX.lastIndex, m = LEX.exec(text); if (!m) slip(`Não conheço o sinal “${text.slice(at).trim()[0]}”.`); T.push(m[1] ? {n: m[1]} : {s: {'−': '-', '–': '-', '·': '*', '×': '*', '÷': '/', ':': '/', 'π': 'pi'}[m[2] || m[3]] || ALIAS[m[2] || m[3]] || m[2] || m[3]}); }
    const is = (...s) => T[p] && s.includes(T[p].s), take = (...s) => is(...s) && T[p++].s, starts = () => T[p] && (T[p].n !== undefined || F[T[p].s] || is('(', 'pi', 'e', 'ans', 'C'));
    const mod = () => { let a = sum(); while (take('mod')) a = {k: 'mod', a, b: sum()}; return a; };
    const sum = () => { let a = product(), s; while (s = take('+', '-')) a = {k: s, a, b: product()}; return a; };
    const product = () => { let a = signed(); for (;;) { const s = take('*', '/'); if (s) a = {k: s, a, b: signed()}; else if (starts()) a = {k: '*', a, b: picked(), close: true}; else return a; } };
    const signed = () => take('-') ? {k: 'neg', a: signed()} : take('+') ? signed() : picked();
    const picked = () => { let a = raised(); while (is('C') && !(T[p + 1]?.s === '(' && pair(p + 1))) { p++; a = {k: 'C', a, b: raised()}; } return a; };
    const pair = i => { let d = 0; for (; i < T.length; i++) { if (T[i].s === '(') d++; if (T[i].s === ')' && !--d) return false; if (T[i].s === ',' && d === 1) return true; } return false; };
    const exponent = () => take('-') ? {k: 'neg', a: exponent()} : raised(), raised = () => { const a = after(); return take('^') ? {k: '^', a, b: exponent()} : a; };
    const after = () => { let a = atom(), s; while (s = take('!', '°', '²', '³')) a = s === '!' || s === '°' ? {k: s, a} : {k: '^', a, b: {k: 'n', n: s === '²' ? '2' : '3'}}; return a; };
    const list = () => { const l = [mod()]; while (take(',')) l.push(mod()); take(')'); return l; };
    const atom = () => {
      const t = T[p++]; if (!t) slip(T.length ? "Falta alguma coisa no fim." : ''); if (t.n !== undefined) return {k: 'n', n: t.n}; if (++open > 400) slip("Isso é comprido demais.");
      if (t.s === '(') { const a = mod(); if (is(',')) slip("Escreva os decimais com ponto: 0.5"); take(')'); return {k: '()', a}; }
      if (['pi', 'e', 'ans'].includes(t.s)) return {k: t.s};
      if (t.s === 'C' && take('(')) { const l = list(); return l.length === 2 ? {k: 'C', a: l[0], b: l[1]} : slip("C precisa de dois números: C(5, 2)"); }
      if (F[t.s]) {
        const up = t.s !== 'sqrt' && take('^') ? exponent() : null, turned = up?.k === 'neg' && up.a.n === '1' && INVERSE[t.s], f = turned || t.s; let l;
        if (take('(')) l = list(); else if (f === 'sqrt') l = [after()]; else { let a = signed(); const flat = t => t && (t.n !== undefined || ['pi', 'e', 'ans'].includes(t.s)); for (;;) if (flat(T[p])) a = {k: '*', a, b: picked(), close: true}; else if (is('/') && flat(T[p + 1])) { p++; a = {k: '/', a, b: picked()}; } else break; l = [a]; } // sin π/4 is the sine of a quarter of π
        if (l.length > 1 && !/gcd|lcm/.test(f)) slip("Escreva os decimais com ponto: 0.5"); const a = {k: 'f', f, l}; return up && !turned ? {k: '^', a, b: up} : a;
      }
      slip(t.s === ',' ? "Escreva os decimais com ponto: 0.5" : t.s === ')' ? "Há um parêntese sobrando." : "Falta alguma coisa aí.");
    };
    const a = mod(); if (T[p]) slip(is(')') ? "Há um parêntese sobrando." : is(',') ? "Escreva os decimais com ponto: 0.5" : "Falta alguma coisa aí."); return a;
  }
  let last = null;
  function run(a) {
    switch (a.k) {
      case 'n': { const [w, f = ''] = a.n.split('.'); return one(Q(BigInt((w + f) || 0), 10n ** BigInt(f.length))); }
      case 'pi': return one(I, 1n, I); case 'e': return one(I, 1n, O, I); case 'ans': return last || slip("Ainda não há um último resultado."); case '()': return run(a.a); case 'neg': return minus(run(a.a));
      case '+': return plus(run(a.a), run(a.b)); case '-': return plus(run(a.a), minus(run(a.b))); case '*': return times(run(a.a), run(a.b)); case '/': return over(run(a.a), run(a.b));
      case '^': { const b = run(a.a), x = run(a.b), q = ratio(x), s = b.t?.[0]; return b.t?.length === 1 && q && same(s.q, I) && s.r === 1n ? one(I, 1n, mul(s.p, q), mul(s.x, q)) : power(b, x); }
      case '!': return factorial(run(a.a)); case '°': return times(run(a.a), one(Q(1n, 180n), 1n, I)); case 'C': return choose(run(a.a), run(a.b)); case 'mod': { let l = a.a; while (l.k === '()') l = l.a; return modulo(l, run(a.b)); }
      case 'f': return F[a.f](...a.l.map(run));
    }
  }

  // ---------------------------------------------------------------- writing it down
  const RANK = {mod: 0, '+': 1, '-': 1, neg: 1.5, '*': 2, '/': 3, C: 5, f: 4, '^': 4}, rank = a => RANK[a.k] ?? 5, bare = a => a.k === '()' ? bare(a.a) : a;
  /** The sum as it was understood, as a formula: so that one can see whether 1/2π is a half of π. */
  function tex(a) {
    const b = (x, n) => { x = bare(x); return rank(x) < n ? `\\left(${tex(x)}\\right)` : tex(x); };
    switch (a.k) {
      case 'n': return a.n; case 'pi': return '\\pi '; case 'e': return 'e'; case 'ans': return '\\text{ans}'; case '()': return tex(bare(a)); case 'neg': return '-' + b(a.a, 2);
      case '+': return b(a.a, 1) + '+' + b(a.b, 1.6); case '-': return b(a.a, 1) + '-' + b(a.b, 1.6);
      case '*': { const r = b(a.b, 2); return b(a.a, 2) + (a.close && !/^[\d\\]*\d/.test(r) ? '\\,' : '\\cdot ') + r; } case '/': return `\\frac{${tex(bare(a.a))}}{${tex(bare(a.b))}}`;
      case '^': { const x = bare(a.a); return x.k === 'f' && !/sqrt|abs|gcd|lcm/.test(x.f) ? `\\left(${tex(x)}\\right)^{${tex(bare(a.b))}}` : `${x.k === '/' || rank(x) < 5 && !(x.k === 'f' && x.f === 'abs') ? `\\left(${tex(x)}\\right)` : tex(x)}^{${tex(bare(a.b))}}`; }
      case '!': return b(a.a, 5) + '!'; case '°': return b(a.a, 5) + '^{\\circ}'; case 'C': return `\\binom{${tex(bare(a.a))}}{${tex(bare(a.b))}}`; case 'mod': return b(a.a, 1) + '\\bmod ' + b(a.b, 1.6);
      case 'f': { const l = a.l.map(x => tex(bare(x))).join(',\\,'); return a.f === 'sqrt' ? `\\sqrt{${l}}` : a.f === 'abs' ? `\\left|${l}\\right|` : `${/gcd|lcm/.test(a.f) ? `\\operatorname{${a.f}}` : '\\' + a.f}\\left(${l}\\right)`; }
    }
  }
  const frac = ([n, d]) => d === 1n ? `${n}` : `${n}/${d}`, up = (b, q) => same(q, I) ? b : `${b}^${q[1] === 1n && q[0] > 0n ? q[0] : `(${frac(q)})`}`;
  /** One term the way the answers of the exercises are written: 3/4*sqrt(2)*pi^(-2) */
  const line = t => { const f = [...(t.r === 1n ? [] : [`sqrt(${t.r})`]), ...(t.p[0] ? [up('pi', t.p)] : []), ...(t.x[0] ? [up('e', t.x)] : [])], [n, d] = t.q; return !f.length ? frac(t.q) : (big(n) === 1n && d === 1n ? (n < 0n ? '-' : '') : frac(t.q) + '*') + f.join('*'); };
  const pretty = s => s.replace(/sqrt\((\d+)\)/g, '√$1').replace(/pi/g, 'π').replace(/\*/g, '·').replace(/-/g, '−');
  const formula = t => {
    const [n, d] = t.q, top = [], low = [], put = (b, q) => q[0] && (q[0] > 0n ? top : low).push(same([big(q[0]), q[1]], I) ? b : `${b}^{${frac([big(q[0]), q[1]])}}`); if (t.r !== 1n) top.push(`\\sqrt{${t.r}}`); put('\\pi ', t.p); put('e', t.x);
    const N = (big(n) === 1n && top.length ? '' : big(n)) + top.join('\\,'), D = (d === 1n ? '' : d) + low.join('\\,'); return [n < 0n, D ? `\\frac{${N}}{${D}}` : N];
  };
  const digits = v => { if (!v) return '0'; const a = Math.abs(v); if (a >= 1e12 || a < 1e-6) { const [m, x] = v.toExponential(8).split('e'); return `${+m}e${+x}`; } return String(+v.toPrecision(11)); };
  /** The power of ten for what is too large or too small for the machine's own numbers. */
  const giant = t => { const l = size(t.q[0]) - size(t.q[1]) + Math.log10(Number(t.r)) / 2 + near(t.p) * Math.log10(Math.PI) + near(t.x) * Math.LOG10E, x = Math.floor(l); return `${t.q[0] < 0n ? '-' : ''}${+(10 ** (l - x)).toPrecision(7)}e${x}`; };
  const primes = n => { const f = []; n = Number(n); for (let d = 2; d * d <= n; d += d === 2 ? 1 : 2) { let k = 0; while (n % d === 0) { n /= d; k++; } if (k) f.push([d, k]); } if (n > 1) f.push([n, 1]); return f; };
  /** {tex, plain, answer, decimal, same, primes} of a text; {error} if it makes no sense. */
  function work(text, before) {
    if (!text.trim()) return {}; if (text.length > 400) return {error: "Isso é comprido demais."};
    try {
      last = before || null; const a = read(text), v = run(a), o = {value: v, asked: tex(a), said: text.trim()}; let x = val(v);
      if (v.t) {
        const long = v.t.some(t => `${t.q[0]}${t.q[1]}${t.r}`.length > 60); let s = '', p = '';
        if (!v.t.length) s = p = '0'; else if (!long) [...v.t].sort((a, b) => (a.r !== 1n || a.p[0] || a.x[0] ? 1 : 0) - (b.r !== 1n || b.p[0] || b.x[0] ? 1 : 0)).forEach((t, i) => { const [neg, f] = formula(t), l = line(t); s += (neg ? '-' : i ? '+' : '') + f; p += i && !l.startsWith('-') ? '+' + l : l; });
        o.exact = !long; o.tex = s; o.plain = pretty(p); if (!long && v.t.length < 2) o.answer = p;
        const q = ratio(v), huge = v.t.length === 1 && (!Number.isFinite(x) || !x || long); o.decimal = huge ? giant(v.t[0]) : digits(x);
        if (q && !long) { let d = q[1]; for (const p of [2n, 5n]) while (d % p === 0n) d /= p; o.same = d === 1n && near(q) === +o.decimal; if (q[1] === 1n && big(q[0]) < 10n ** 15n) o.decimal = ''; if (q[1] === 1n && q[0] > 30n && q[0] < 10n ** 12n) { const f = primes(q[0]); if (f.length > 1 || f[0][1] > 1) o.primes = f; else o.prime = true; } }
        if (long && q?.[1] === 1n) o.length = big(q[0]).toString().length;
      } else { rough(x); o.exact = false; o.decimal = digits(x); o.plain = x.toPrecision(15).includes('e') ? `(${x.toPrecision(15).replace(/e\+?(-?\d+)/, '*10^($1)')})` : String(+x.toPrecision(15)); }
      return o;
    } catch (e) { if (e instanceof Slip) return {error: e.message}; if (e instanceof RangeError) return {error: "Esse número é grande demais para esta máquina."}; throw e; }
  }
  const ten = s => s.replace(/^-/, '−').replace(/e(-?\d+)$/, (_, x) => ` · 10^{${x}}`);
  const SUP = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'}, high = s => String(s).replace(/./g, c => SUP[c] || c), shown = s => s.replace('-', '−').replace(/e(−|-)?(\d+)$/, (_, m, x) => ' · 10' + high((m ? '-' : '') + x));

  // ---------------------------------------------------------------- the page
  const KEYS = [['√', '√('], ['xʸ', '^'], ['(', '('], [')', ')'], ['⌫', 'del', "Apagar"], ["Zerar", 'clear'],
    ['π', 'π', '', '°', '°', "graus"], ['e', 'e'], ['7', '7'], ['8', '8'], ['9', '9'], ['÷', '÷', "dividido por"],
    ['ln', 'ln(', '', '|x|', 'abs('], ['n!', '!', "fatorial"], ['4', '4'], ['5', '5'], ['6', '6'], ['×', '×', "vezes"],
    ['sin', 'sin(', '', 'sin⁻¹', 'arcsin('], ['C(n,k)', 'C('], ['1', '1'], ['2', '2'], ['3', '3'], ['−', '−', "menos"],
    ['cos', 'cos(', '', 'cos⁻¹', 'arccos('], ['mod', ' mod '], ['0', '0'], ['.', '.', "ponto"], [',', ', ', "vírgula"], ['+', '+', "mais"],
    ['tan', 'tan(', '', 'tan⁻¹', 'arctan('], ['gcd', 'gcd(', '', 'lcm', 'lcm('], ["Inv", 'inv', "funções inversas"], ["Ans", 'ans', "último resultado"], ['=', 'go', "igual"]];
  /** Builds the page inside `box`. `use(text)` puts a result into the answer of the exercise; `open()` says whether there is one that takes it. */
  function page(box, {use, open}) {
    const el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };
    const math = (e, t, plain) => { const K = document.getElementById("fórmulas")?.sheet && globalThis.katex; e.textContent = ''; if (K) try { K.render(t, e, {throwOnError: true}); return; } catch {} e.textContent = plain; };
    const field = el('input', {id: 'sumin', autocomplete: 'off', spellcheck: false, placeholder: '3/4 · √2', ariaLabel: "A sua conta"}), result = el('div', {id: 'sumout'}), take = el('button', {className: 'do', textContent: "Usar como resposta", hidden: true}), keys = el('div', {id: 'sumkeys'}), tape = el('div', {id: 'sumtape'}), pad = el('div', {id: 'sumpad'}, el('div', {id: 'sumscreen'}, field, take, result), keys);
    for (const [a, v] of [['inputmode', 'none'], ['autocapitalize', 'off'], ['enterkeyhint', 'go'], ['maxlength', '400']]) field.setAttribute(a, v); result.setAttribute('role', 'status'); // its own keys stay below, so the tablet's keyboard is not needed
    const rows = []; let now = {}, previous = null;
    function show(o, loud) {
      now = o; result.replaceChildren(); result.classList.toggle('bad', !!o.error && loud);
      if (o.error) { if (loud) result.append(el('p', {textContent: o.error})); } else if (o.value) {
        const whole = el('div', {className: 'sum'}), asked = el('span'), got = el('b'); math(asked, o.asked, o.said); whole.append(asked); result.append(whole);
        if (o.exact) { math(got, '=' + o.tex, '= ' + o.plain); result.append(got); }
        if (o.decimal) result.append(el(o.exact ? 'span' : 'b', {textContent: (o.same ? '= ' : '≈ ') + shown(o.decimal) + (o.length ? ` (${o.length} algarismos)` : '')}));
        if (o.primes) result.append(el('span', {className: 'small', textContent: '= ' + o.primes.map(([p, k]) => p + (k > 1 ? high(k) : '')).join(' · ')})); if (o.prime) result.append(el('span', {className: 'small', textContent: "um número primo"}));
        for (const e of result.children) { e.style.fontSize = ''; const k = e.querySelector('.katex'); if (k && k.offsetWidth > result.clientWidth) e.style.fontSize = `${Math.max(.5, result.clientWidth / k.offsetWidth * .97)}em`; }
      }
      take.hidden = !(o.answer && open());
    }
    const fresh = () => show(work(field.value, previous), false);
    function go() {
      if (!field.value.trim()) return; const o = work(field.value, previous); show(o, true); if (o.error || !o.value) return; o.full = o.said.replace(/ans/g, `(${rows[0]?.plain || rows[0]?.full || ''})`); previous = o.value; field.value = '';
      rows.unshift(o); rows.length = Math.min(rows.length, 12); list();
    }
    function list() { tape.replaceChildren(...rows.map(o => { const b = el('button', {}, el('span', {textContent: o.said}), el('b', {textContent: o.exact ? '= ' + o.plain : '≈ ' + shown(o.decimal)})); b.ariaLabel = `Inserir ${o.exact ? o.plain : o.decimal}`; b.onmousedown = e => e.preventDefault(); b.onclick = () => insert(/^[\d.]+$/.test(o.plain) || !o.plain ? o.plain || `(${o.full})` : `(${o.plain})`); return b; })); }
    function insert(s) {
      if (!field.value && /^[+−×÷^!]|^ mod/.test(s) && previous && s !== '−') s = 'ans' + s; const a = field.selectionStart ?? field.value.length, b = field.selectionEnd ?? a; field.setRangeText(s, a, b, 'end'); if (field.selectionEnd === field.value.length) field.scrollLeft = 1e6; fresh();
    }
    const press = {go, clear: () => { field.value = ''; previous = null; rows.length = 0; list(); show({}); }, inv: () => { const on = keys.classList.toggle('inv'); for (const b of keys.children) if (b.other) { [b.textContent, b.other[0]] = [b.other[0], b.textContent]; [b.put, b.other[1]] = [b.other[1], b.put]; b.ariaLabel = b.textContent === '°' ? "graus" : b.textContent; } else if (b.put === 'inv') { b.ariaPressed = on; b.classList.toggle('on', on); } },
      del: () => { const a = field.selectionStart, b = field.selectionEnd; if (a !== b) field.setRangeText('', a, b, 'end'); else if (a) { const w = field.value.slice(0, a).match(/(?:arc(?:sin|cos|tan)\(|(?:sin|cos|tan|ln|abs|gcd|lcm|C|√)\(| mod |ans|, |.)$/s)[0].length; field.setRangeText('', a - w, a, 'end'); } fresh(); }};
    for (const [label, put, say, label2, put2] of KEYS) {
      const b = el('button', {textContent: label, type: 'button'}); b.put = put; if (say) b.ariaLabel = say; if (label2) b.other = [label2, put2]; if (/^[\d.]$/.test(label)) b.className = 'num'; if (put === 'go') b.className = 'go'; if (/^(del|clear|inv)$/.test(put)) b.className = 'act';
      b.onmousedown = e => e.preventDefault(); b.onclick = () => press[b.put] ? press[b.put]() : insert(b.put); keys.append(b);
    }
    field.oninput = () => { if (field.value.includes('=')) { field.value = field.value.replace(/=/g, ''); go(); } else fresh(); };
    field.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); go(); } }; take.onclick = () => use(now.answer);
    const question = el('p', {id: 'sumq'}); box.append(question, pad, tape, el('p', {className: 'small', textContent: "Um aritmômetro de latão, de Paris. Frações, raízes, π e e continuam exatos. Os ângulos são em radianos; para graus, aperte Inv e depois °. Toque num resultado antigo para usá-lo de novo."}));
    return {question, refresh: () => { take.hidden = !(now.answer && open()); field.focus({preventScroll: true}); }};
  }
  return {work, page, val};
})();
if (typeof module !== 'undefined') module.exports = Calc;
