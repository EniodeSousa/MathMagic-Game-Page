// Riddles for the gates and the lords of the places abroad (realms.js). Every one is made up on the spot, and has exactly one right answer.
// make(kind, words) gives {text, hint, figure, options, key, no(option), yes}; ask(...) turns one into three rings on the floor.
const Puzzles = (() => {
  const pick = l => l[Math.floor(Math.random() * l.length)], int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), big = s => s[0].toUpperCase() + s.slice(1);
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], ORD = ['first', 'second', 'third', 'fourth'], INK = '#0f1c56', BLUE = '#1f41b4', RED = '#e2382a';
  const rows = l => `<ul class="said">${l.map(([who, text]) => `<li><b>${who}</b><span>${text}</span></li>`).join('')}</ul>`;
  const svg = (w, h, label, inside) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inside}</svg>`;
  /** The right number and three others that somebody might get, sorted. */
  const near = (key, others, n = 4) => { const l = [key]; for (const o of [...mix(others), key + 1, key - 1, key + 2, key + 3, key + 5]) if (l.length < n && Number.isInteger(o) && o > 0 && !l.includes(o)) l.push(o); return l.sort((a, b) => a - b); };
  const perms = l => l.length < 2 ? [l] : l.flatMap((v, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [v, ...p]));
  const KINDS = {
    /** Four things in a row, and what is known about them. */
    order(w) {
      const L = w.items, all = perms([0, 1, 2, 3]);
      for (;;) {
        const right = pick(all), at = (p, i) => p.indexOf(i), clues = mix([0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].filter(j => j !== i).flatMap(j => [[`${big(L[i])} ${w.before} ${L[j]}.`, p => at(p, i) < at(p, j)], ...(i < j ? [[`${big(L[i])} and ${L[j]} are neighbours.`, p => Math.abs(at(p, i) - at(p, j)) === 1], [`${big(L[i])} and ${L[j]} are not neighbours.`, p => Math.abs(at(p, i) - at(p, j)) > 1]] : [])]).concat([[`${big(L[i])} is neither the first nor the last.`, p => at(p, i) % 3 > 0], [`${big(L[i])} is not the ${ORD[at(right, i) ? 0 : 3]}.`, p => at(p, i) !== (at(right, i) ? 0 : 3)]]))).filter(c => c[1](right)).slice(0, 4);
        const fits = l => all.filter(p => l.every(c => c[1](p))); if (fits(clues).length !== 1) continue; const said = clues.filter((c, i) => fits(clues.filter((_, k) => k !== i)).length > 1); if (fits(said).length !== 1 || said.length < 3) continue;
        const n = int(0, 3), key = big(L[right[n]]);
        return {text: `${w.line} Which is the ${ORD[n]}?`, hint: 'Put down what is certain, and try the rest.', figure: rows(said.map((c, i) => [i + 1, c[0]])), options: L.map(big), key, words: true, said, n, perms: all, no: o => `If ${o.replace(/^The /, 'the ')} were the ${ORD[n]}, not all of the sentences could be true. The order is ${right.map(i => L[i]).join(', ')}.`, yes: `Right: ${right.map(i => L[i]).join(', ')}.`};
      }
    },
    /** What balances what. */
    scales(w) {
      const [A, B, C] = w.things, one = s => s[0], many = s => s[1];
      if (Math.random() < .5) { let p, q; do { p = int(3, 7); q = int(2, 5); } while (p * q % 2 || p * q / 2 < 4); const key = p * q / 2; return {text: `${w.scene} How many ${many(C)} weigh as much as one ${one(A)}?`, hint: `First find out what two ${many(A)} weigh, in ${many(C)}.`, figure: rows([['=', `Two ${many(A)} weigh as much as ${NUM[p]} ${many(B)}.`], ['=', `One ${one(B)} weighs as much as ${NUM[q]} ${many(C)}.`]]), options: near(key, [p * q, p + q, key - 2]).map(String), key: String(key), facts: [p, q, 0], no: o => `Not ${o}. Two ${many(A)} are ${p} ${many(B)}, and that is ${p * q} ${many(C)}. So one is ${key}.`, yes: `Two ${many(A)} are ${p * q} ${many(C)}, so one is ${key}. The scales stand still.`}; }
      const m = int(2, 4), b = int(2, 5), k = (m + 1) * b, key = m * b; return {text: `${w.scene} How many ${many(C)} weigh as much as one ${one(A)}?`, hint: `Put ${NUM[m]} ${many(B)} in the place of the ${one(A)}.`, figure: rows([['=', `One ${one(A)} and one ${one(B)} together weigh as much as ${k} ${many(C)}.`], ['=', `One ${one(A)} weighs as much as ${NUM[m]} ${many(B)}.`]]), options: near(key, [k, b, k - m, k / 2]).map(String), key: String(key), facts: [m, k, 1], no: o => `Not ${o}. One ${one(A)} and one ${one(B)} are ${m + 1} ${many(B)}, and that is ${k} ${many(C)}. So a ${one(B)} is ${b}, and the ${one(A)} is ${key}.`, yes: `${/^[aeio]/.test(one(B)) ? 'An' : 'A'} ${one(B)} is ${b} ${many(C)}, so the ${one(A)} is ${m} times ${b}, and that is ${key}.`};
    },
    /** A magic square with holes in it. */
    square(w) {
      const F = [[1, 1, 0], [1, -1, -1], [1, 0, 1], [1, -1, 1], [1, 0, 0], [1, 1, -1], [1, 0, -1], [1, 1, 1], [1, -1, 0]], det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      for (;;) {
        const x = int(1, 6), y = int(1, 6), m = int(x + y + 1, x + y + 9), v = F.map(f => f[0] * m + f[1] * x + f[2] * y); if (new Set(v).size < 9) continue; const cells = mix([0, 1, 2, 3, 4, 5, 6, 7, 8]), shown = cells.slice(0, 4), t = cells[4]; if (![0, 1, 2, 3].some(i => { const [a, b, c] = shown.filter((_, k) => k !== i); return det(F[a], F[b], F[c]); })) continue;
        // there has to be a first step: a line with two known numbers, once the sum is known
        const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], know = new Set(shown); for (let go = true; go;) { go = false; for (const l of LINES) { const left = l.filter(i => !know.has(i)); if (left.length === 1) { know.add(left[0]); go = true; } } } if (!know.has(t)) continue;
        const key = v[t], sum = 3 * m;
        return {text: `${w.scene} Every row, every column and both diagonals have the same sum: ${sum}. What stands at the question mark?`, hint: `Look for a line in which only one number is missing.`, figure: svg(186, 186, 'A square of nine fields', v.map((n, i) => `<g transform="translate(${3 + i % 3 * 60} ${3 + Math.floor(i / 3) * 60})"><rect width="60" height="60" fill="${i === t ? '#ffd9c8' : '#fffaf0'}" stroke="${BLUE}" stroke-width="2.5"/><text x="30" y="41" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="${i === t ? RED : INK}">${i === t ? '?' : shown.includes(i) ? n : ''}</text></g>`).join('')), options: near(key, [v[cells[5]], v[cells[6]], v[cells[7]]]).map(String), key: String(key), v, shown, t, sum, no: o => `With ${o} there, some line would not make ${sum}. It is ${key}.`, yes: `${key}. Every line makes ${sum}.`};
      }
    },
    /** What comes next. */
    tune(w) {
      const a = int(1, 6), d = int(2, 7), R = [() => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] + d); return [l, `it goes up by ${d} every time`]; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] + d + i); return [l, `the steps are ${d}, ${d + 1}, ${d + 2} and so on, one more every time`]; }, () => { const b = a + int(1, 4), l = [a, b]; for (let i = 0; i < 5; i++) l.push(l[i] + l[i + 1]); return [l, 'every number is the sum of the two before it']; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] * 2 + 1); return [l, 'each is twice the one before, and one more']; }, () => { const u = d + 2, v = int(1, d), l = [a]; for (let i = 0; i < 6; i++) l.push(l[i] + (i % 2 ? -v : u)); return [l, `it goes up by ${u} and down by ${v}, in turns`]; }, () => { const s = int(1, 3), c = int(0, 5), l = [0, 1, 2, 3, 4, 5].map(i => (s + i) ** 2 + c); return [l, c ? `these are the squares, each with ${c} added` : 'these are the squares']; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] * 2 - 1 + (a < 2 ? 1 : 0)); return [l, a < 2 ? 'each is twice the one before' : 'each is twice the one before, less one']; }];
      const [l, why] = pick(R)(), key = l.pop(), last = l[l.length - 1], step = last - l[l.length - 2];
      return {text: `${w.scene} What comes next?`, hint: 'Look at the steps from one to the next.', figure: `<p class="tune">${l.join(', ')}, <b>?</b></p>`, options: near(key, [last + Math.abs(step), key + d, key - 1, key + 1, 2 * last].filter(n => n !== key)).map(String), key: String(key), l, no: o => `Not ${o}. ${big(why)}: ${key}.`, yes: `${key}: ${why}.`};
    },
    /** Which figure can be drawn without lifting the hand? */
    stroke(w) {
      const P = [[14, 14], [62, 14], [14, 62], [62, 62], [38, 38], [38, 4]], figure = n => { const e = []; const have = (i, j) => e.some(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j)); for (let i = 1; i < 6; i++) { const j = int(0, i - 1); e.push([j, i]); } while (e.length < n) { const i = int(0, 5), j = int(0, 5); if (i !== j && !have(i, j)) e.push([Math.min(i, j), Math.max(i, j)]); } return e; }, odd = e => P.filter((_, i) => e.filter(([a, b]) => a === i || b === i).length % 2).length;
      const list = []; while (list.length < 4) { const e = figure(int(8, 10)), o = odd(e); if (list.length ? o > 2 : o <= 2) list.push({e, o}); } const L = mix(list), names = ['A', 'B', 'C', 'D'], key = names[L.findIndex(f => f.o <= 2)];
      return {text: `${w.scene} Only one of the four can be drawn in one line, without lifting the hand and without drawing any piece twice. Which?`, hint: 'Count the lines at every point. Where the number is odd, one has to begin or to stop.', figure: svg(340, 100, 'Four figures of points and lines, A to D', L.map((f, i) => `<g transform="translate(${4 + i * 84} 2)"><g stroke="${BLUE}" stroke-width="2.6" stroke-linecap="round">${f.e.map(([a, b]) => `<path d="M${P[a].join(' ')}L${P[b].join(' ')}"/>`).join('')}</g><g fill="${RED}">${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}</g><text x="38" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-weight="bold" fill="${INK}">${names[i]}</text></g>`).join('')), options: names, key, L, no: o => `In ${o}, ${NUM[L[names.indexOf(o)].o]} points have an odd number of lines, and at most two may. It was ${key}.`, yes: `${key} has ${L[names.indexOf(key)].o ? 'only two points with an odd number of lines: one to begin at, and one to stop at' : 'an even number of lines at every point'}.`};
    },
    /** All, some, none: which sentence follows? */
    syllogism(w) {
      const [A, B, C, D] = pick(w.classes), long = Math.random() < .5, S = long ? [A, B, C, D] : [A, B, C], n = S.length, forms = {all: (i, j) => ({text: `All ${S[i]} are ${S[j]}.`, holds: T => T.every(t => !(t >> i & 1) || t >> j & 1)}), no: (i, j) => ({text: `No ${S[i]} are ${S[j]}.`, holds: T => T.every(t => !(t >> i & 1 && t >> j & 1))}), some: (i, j) => ({text: `Some ${S[i]} are ${S[j]}.`, holds: T => T.some(t => t >> i & 1 && t >> j & 1)})};
      const e = n - 1, said = [...Array.from({length: n - 2}, (_, i) => forms.all(i, i + 1)), Math.random() < .5 ? forms.all(e - 1, e) : Math.random() < .5 ? forms.no(e - 1, e) : forms.no(e, e - 1)];
      // a sentence about all or none follows if no kind of thing that the premises allow breaks it; one about some never does
      const left = Array.from({length: 2 ** n}, (_, t) => t).filter(t => said.every(s => s.holds([t]))), follows = s => !s.some && s.holds(left), all = [forms.all(0, e), forms.no(0, e), forms.no(e, 0), forms.all(e, 0), forms.all(1, 0), {...forms.some(0, e), some: true}, {...forms.some(e, 0), some: true}], good = all.filter(follows), bad = all.filter(s => !follows(s)), right = pick(good), options = mix([right, ...mix(bad).slice(0, 3)]);
      return {text: `${w.scene} What must then be true?`, hint: 'Only what follows from the sentences counts. It does not matter whether they are sensible.', figure: rows(said.map((s, i) => [i + 1, s.text])), options: options.map(s => s.text.slice(0, -1)), key: right.text.slice(0, -1), words: true, said, all, n, no: () => `That does not follow. What follows is: ${right.text}`, yes: `Right. ${right.text}`};
    },
    /** Wedges in clay: ones, tens, and sixties. */
    wedges(w) {
      const a = int(1, 5), b = pick([int(11, 19), int(21, 35), int(41, 54), int(2, 9)]), key = 60 * a + b, one = (x, y) => `<path d="M${x} ${y}h11l-5.500 8z M${x + 4.6} ${y + 6}h1.800v14h-1.800z"/>`, ten = (x, y) => `<path d="M${x + 14} ${y}L${x} ${y + 10}L${x + 14} ${y + 20}L${x + 8} ${y + 10}z"/>`;
      const digit = (n, x) => { const t = Math.floor(n / 10), o = n % 10; let s = ''; for (let i = 0; i < t; i++) s += ten(x + i % 3 * 15, 20 + Math.floor(i / 3) * 24); const X = x + Math.min(3, t) * 15 + (t ? 6 : 0); for (let i = 0; i < o; i++) s += one(X + i % 3 * 13, (o > 6 ? 8 : o > 3 ? 20 : 32) + Math.floor(i / 3) * 23); return s; };
      return {text: `${w.scene} Which number is it?`, hint: 'A wedge is one, and a corner is ten. After fifty-nine one starts again, one place further left: there every wedge is worth sixty.', figure: svg(220, 86, 'A number in wedges, in two places', `<rect x="2" y="2" width="216" height="82" rx="14" fill="#e2b98a" stroke="#8a5a33" stroke-width="3"/><g fill="#5a3018">${digit(a, 26)}${digit(b, 108)}</g>`), options: near(key, [10 * a + b, a + b, 60 * a + b + 60, 60 * a + b - 10, 60 * b + a, 100 * a + b]).map(String), key: String(key), a, b, no: o => `Not ${o}. On the left stand ${a} sixties, on the right ${b}: ${60 * a} and ${b} are ${key}.`, yes: `${a} times sixty and ${b}: ${key}.`};
    },
    /** Multiplying as the scribes did: by doubling, and by marking the right rows. */
    doubling(w) {
      const m = pick([5, 6, 7, 9, 10, 11, 13, 14, 19, 21, 22, 25, 26]), n = int(12, 38), R = [1, 2, 4, 8, 16].filter(p => p <= m), set = v => R.filter(p => v & p), say = v => set(v).join(', '), key = say(m), others = mix(Array.from({length: 2 ** R.length - 1}, (_, i) => i + 1).filter(v => v !== m && Math.abs(set(v).length - set(m).length) < 2)).slice(0, 3);
      return {text: `${w.scene} The scribe wants ${m} times ${n}. He writes 1 and ${n}, doubles both again and again, marks some of the rows, and adds up what stands on their right. Which rows does he mark?`, hint: `The numbers on the left have to make ${m}.`, figure: `<table class="ledger">${R.map(p => `<tr><td>${p}</td><td>${p * n}</td></tr>`).join('')}</table>`, options: mix([m, ...others]).map(say), key, words: true, m, n, no: o => `${o.split(', ').join(' + ')} is ${o.split(', ').reduce((s, v) => s + +v, 0)}, and not ${m}. It takes ${set(m).join(' + ')}.`, yes: `${set(m).join(' + ')} is ${m}, so ${set(m).map(p => p * n).join(' + ')} is ${m * n}.`};
    },
    /** One false coin among many. */
    coins(w) {
      const n = pick([int(4, 9), int(10, 27), int(28, 80)]), key = Math.ceil(Math.log(n) / Math.log(3) - 1e-9);
      return {text: `${w.scene} There are ${n} of them, they all look alike, and one is a little lighter than the others. You have a pair of scales, without weights. How many weighings are enough, if you are clever and unlucky?`, hint: 'Do not make two heaps. Make three.', figure: '', options: near(key, [key + 1, key + 2, key - 1, Math.floor(n / 2) > 5 ? Math.floor(n / 2) : 5]).map(String), key: String(key), n, no: o => +o < key ? `${big(NUM[+o] || o)} ${+o === 1 ? 'weighing tells' : 'weighings tell'} at most ${3 ** +o} apart, and there are ${n}. It takes ${key}.` : `Fewer are enough: ${key}. With three heaps every weighing leaves only a third.`, yes: `${key}. Each weighing leaves a third, and ${n} is not more than ${3 ** key}.`};
    },
    /** Whoever takes the last one wins. */
    nim(w) {
      const k = int(3, 5), r = int(1, k), n = (k + 1) * int(2, 5) + r;
      return {text: `${w.scene} ${n} ${w.what} lie on the ground. You take one, two, or up to ${NUM[k]}, then your opponent does, and so on. Whoever takes the last one wins. You begin. How many do you take?`, hint: `What do you have to leave, so that every answer of the other one can be answered? Begin with ${k + 1}.`, figure: '', options: Array.from({length: k}, (_, i) => String(i + 1)), key: String(r), n, k, no: o => `That leaves ${n - o}, and now the other one can leave ${n - o - (n - o) % (k + 1) || 0}, which is a multiple of ${k + 1}. You should have done that: take ${NUM[r]}.`, yes: `That leaves ${n - r}, a multiple of ${k + 1}. Whatever the other one takes, you fill it up to ${k + 1}.`};
    },
    /** Four have to cross, with one light. */
    bridge(w) {
      const t = [int(1, 2)]; t.push(t[0] + int(1, 2)); t.push(t[1] + int(2, 5)); t.push(t[2] + int(1, 4)); const [a, b, c, d] = t, one = 2 * a + b + c + d, two = a + 3 * b + d, key = Math.min(one, two), by = two < one ? `The two quick ones go first, and one brings the light back. Then the two slow ones go together, and the other quick one brings it back.` : 'The quickest one takes each of the others across, and brings the light back.';
      return {text: `${w.scene} They need ${a}, ${b}, ${c} and ${d} minutes. At most two can cross together, at the pace of the slower one, and somebody has to bring the light back. How many minutes does it take, at best?`, hint: 'Must the quickest one always go along? Try sending the two slowest together.', figure: '', options: near(key, [one, two, key - 1, key + 1, a + b + c + d]).map(String), key: String(key), t, no: o => `${+o < key ? 'That is not possible.' : 'It can be done faster.'} ${by} That makes ${key}.`, yes: `${key} minutes. ${by}`};
    },
    /** Two measures, and what can be measured with them. */
    jugs(w) {
      for (;;) {
        const g = int(2, 5), p = int(2, 5), q = int(2, 6), a = g * p, b = g * q; if (p >= q || [2, 3, 4, 5].some(k => p % k === 0 && q % k === 0)) continue; const key = g * int(2, p + q), wrong = mix([key - 2, key - 1, key + 1, key + 2, key + 3, key - 3].filter(v => v > 0 && v % g)); if (key === a || key === b || key === a + b || wrong.length < 3) continue;
        return {text: `${w.scene} You have a measure of ${a} and a measure of ${b}, without any marks. You may fill them, empty them, and pour from one into the other, as often as you like. Which of these amounts can you bring together in the ${w.into}?`, hint: `What do ${a} and ${b} have in common?`, figure: '', options: [key, ...wrong.slice(0, 3)].sort((x, y) => x - y).map(String), key: String(key), a, b, no: o => `${a} and ${b} are both multiples of ${g}, so everything you can pour is one, too. ${o} is not. ${key} is.`, yes: `${key} is a multiple of ${g}, as ${a} and ${b} are. Nothing else can come out.`};
      }
    },
    /** From the temple walls: circles that touch, and a circle in a triangle. */
    touch(w) {
      if (Math.random() < .5) { const m = int(1, 3), n = m + int(1, 2), k = pick([1, 1, 2, 4]), r = n * n * k, s = m * m * k, key = 2 * m * n * k, f = 46 / r, R = 46, S = Math.max(4, s * f), D = 2 * Math.sqrt(R * S), x = 60, X = x + D;
        return {text: `${w.scene} Two circles stand on a line and touch each other. Their radii are ${s} and ${r}. How far apart are the two points where they touch the line?`, hint: 'Join the two centres, and look for a right-angled triangle.', figure: svg(220, 112, 'Two circles on a line, touching each other', `<g fill="#dfe8fb" stroke="${BLUE}" stroke-width="2.200"><path d="M4 100H216"/><circle cx="${x}" cy="${100 - R}" r="${R}"/><circle cx="${X.toFixed(1)}" cy="${(100 - S).toFixed(1)}" r="${S.toFixed(1)}"/></g><path d="M${x} 106H${X.toFixed(1)}" stroke="${RED}" stroke-width="3"/><g font-family="Georgia,serif" font-size="16" fill="${INK}" text-anchor="middle"><text x="${x}" y="${105 - R}">${r}</text><text x="${(X + S + 14).toFixed(1)}" y="92">${s}</text></g>`), options: near(key, [r + s, r - s, key + m, key + 2, key - 2, 2 * key]).map(String), key: String(key), r, s, no: o => `Not ${o}. The centres are ${r + s} apart, and one is ${r - s} higher. ${r + s}² − ${r - s}² is ${key}².`, yes: `${r + s}² − ${r - s}² is ${key * key}, and that is ${key}².`}; }
      const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]), k = a > 5 ? 1 : int(1, 4), [A, B, H] = [a * k, b * k, c * k], key = A + B - H, f = 150 / B, y = 100 - Math.min(92, A * f), rr = key / 2 * Math.min(f, 92 / A);
      return {text: `${w.scene} A triangle with a right angle has the sides ${A}, ${B} and ${H}. A circle sits inside it and touches all three. How wide is the circle, from one side to the other?`, hint: 'From every corner, the two ways to the circle are equally long.', figure: svg(200, 116, 'A right-angled triangle with a circle inside', `<path d="M20 100H170L20 ${y.toFixed(1)}Z" fill="#dfe8fb" stroke="${BLUE}" stroke-width="2.400"/><circle cx="${(20 + rr).toFixed(1)}" cy="${(100 - rr).toFixed(1)}" r="${rr.toFixed(1)}" fill="#ffd9c8" stroke="${RED}" stroke-width="2.200"/><g font-family="Georgia,serif" font-size="15" fill="${INK}" text-anchor="middle"><text x="96" y="114">${B}</text><text x="9" y="${((100 + y) / 2 + 5).toFixed(1)}">${A}</text><text x="112" y="${((100 + y) / 2 - 6).toFixed(1)}">${H}</text></g>`), options: near(key, [key / 2, A, B - A, key + 2, H - A]).map(String), key: String(key), tri: [A, B, H], no: o => `Not ${o}. The two short sides together are ${A + B}. Take away the long one, and what is left is the width: ${key}.`, yes: `${A} + ${B} − ${H} is ${key}.`};
    },
    // ---------------------------------------------------------------- what the spirits ask (spirits.js): who lies, and what follows from it
    /** Each of them always tells the truth, or always lies. */
    knaves(w) {
      const N = w.names, n = N.length, all = Array.from({length: 2 ** n}, (_, m) => N.map((_, i) => !!(m >> i & 1))), count = t => t.filter(Boolean).length, group = t => { const l = N.filter((_, i) => t[i]); return l.length === 0 ? 'None of them' : l.length === n ? `All ${NUM[n]}` : l.length === 1 ? `Only ${l[0]}` : `${big(l.slice(0, -1).join(', '))} and ${l[l.length - 1]}`; };
      const spoken = i => { const [j, k] = mix(N.map((_, a) => a).filter(a => a !== i)), J = N[j], K = N[k]; return [[`${big(J)} lies.`, t => !t[j]], [`${big(J)} tells the truth.`, t => t[j]], [`${big(J)} and ${K} are of the same kind.`, t => t[j] === t[k]], [`${big(J)} and ${K} are not of the same kind.`, t => t[j] !== t[k]], ['Exactly one of us tells the truth.', t => count(t) === 1], ['Exactly two of us tell the truth.', t => count(t) === 2], [`If ${J} tells the truth, so does ${K}.`, t => !t[j] || t[k]], [`${big(J)} lies, or ${K} lies, or both.`, t => !t[j] || !t[k]], ['All of us lie.', t => !count(t)]]; };
      for (;;) {
        const said = N.map((_, i) => pick(spoken(i))), good = all.filter(t => said.every(([, f], i) => f(t) === t[i])); if (good.length !== 1 || new Set(said.map(s => s[0])).size < n) continue; const t = good[0], key = group(t), options = n < 4 ? all.map(group) : mix([key, ...mix(all.filter(a => a !== t && Math.abs(count(a) - count(t)) < 2)).slice(0, 5).map(group)]);
        return {text: `${w.scene} Each of them always tells the truth, or always lies. Who tells the truth?`, hint: 'Suppose that one of them tells the truth, and see what follows.', figure: rows(said.map(([s], i) => [big(N[i]), `“${s}”`])), options, key, words: true, said, worlds: all, t,
          no: o => { const a = all.find(a => group(a) === o), i = said.findIndex(([, f], i) => f(a) !== a[i]); return `“${o}” cannot be. ${big(N[i])} would be ${a[i] ? 'honest' : 'a liar'}, and yet that sentence would be ${a[i] ? 'false' : 'true'}.`; }, yes: `Right: ${key[0].toLowerCase() + key.slice(1) === 'none of them' ? 'nobody here tells the truth' : N.filter((_, i) => t[i]).join(' and ')}.`};
      }
    },
    /** Something is hidden in one of four places, and only so many of the sentences are true. */
    hidden(w) {
      const S = w.spots, I = [0, 1, 2, 3];
      for (;;) {
        const plain = i => { const [j, k] = mix(I.filter(n => n !== i)), J = S[j], K = S[k]; return pick([['It is here.', p => p === i], ['It is not here.', p => p !== i], [`It is ${J}.`, p => p === j], [`It is not ${J}.`, p => p !== j], [`It is ${J}, or ${K}.`, p => p === j || p === k], [`It is neither here nor ${J}.`, p => p !== i && p !== j]]); };
        const said = I.map(plain), i = pick(I), j = pick(I.filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = Math.random() < .5 ? [`Number ${j + 1} is true.`, f] : [`Number ${j + 1} is false.`, p => !f(p)];
        const k = pick([1, 1, 2, 3]), truths = p => said.filter(([, g]) => g(p)).length, good = I.filter(p => truths(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 4) continue;
        return {text: `${w.scene} There is a note on each. ${k > 1 ? `Exactly ${NUM[k]} of the notes are true` : 'Exactly one of the notes is true'}. Where is ${w.thing}?`, hint: 'Take the places one by one: if it were there, how many of the notes would be true?', figure: rows(said.map(([s], i) => [i + 1, `<i>${big(S[i])}:</i> ${s}`])), options: S.map(big), key: big(S[good[0]]), words: true, said, k,
          no: o => { const t = truths(S.findIndex(s => big(s) === o)); return `If it were ${o[0].toLowerCase() + o.slice(1)}, ${t ? `${NUM[t]} of the notes would be` : 'none of the notes would be'} true, not ${NUM[k]}.`; }, yes: `Right: ${S[good[0]]}. Only then ${k > 1 ? `are exactly ${NUM[k]} of the notes` : 'is exactly one of the notes'} true.`};
      }
    },
    /** One of four has done it, and only one of them lies, or only one does not. */
    culprit(w) {
      const N = w.names, I = [0, 1, 2, 3];
      for (;;) {
        const plain = i => { const [j, k] = mix(I.filter(n => n !== i)), J = N[j], K = N[k]; return pick([['It was not me.', p => p !== i], ['It was not me.', p => p !== i], [`It was ${J}.`, p => p === j], [`It was ${J}.`, p => p === j], [`It was not ${J}.`, p => p !== j], [`It was ${J} or ${K}.`, p => p === j || p === k], [`It was neither ${J} nor ${K}.`, p => p !== j && p !== k]]); };
        const said = I.map(plain), i = pick(I), j = pick(I.filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = [`${big(N[j])} is lying.`, p => !f(p)];
        const k = pick([1, 3]), truths = p => said.filter(([, g]) => g(p)).length, good = I.filter(p => truths(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 3) continue; const g = good[0];
        return {text: `${w.scene} One of these four ${w.deed}, and ${k === 1 ? 'only one of them tells the truth' : 'only one of them lies'}. Who was it?`, hint: 'Suppose that it was the first one. How many would then be telling the truth? Then the next.', figure: rows(said.map(([s], i) => [big(N[i]), `“${s}”`])), options: N.map(big), key: big(N[g]), words: true, said, k,
          no: o => { const t = truths(N.findIndex(n => big(n) === o)); return `If it had been ${N.find(n => big(n) === o)}, ${t === 0 ? 'nobody' : t === 1 ? 'only one' : t === 4 ? 'everybody' : NUM[t]} would be telling the truth.`; }, yes: `Right, it was ${N[g]}. ${k === 1 ? 'And only' : 'And only'} ${N[said.findIndex(([, f]) => f(g) === (k === 1))]} ${k === 1 ? 'told the truth' : 'lied'}.`};
      }
    },
    /** Three in a row, and nobody sees what they themselves are wearing. */
    hats(w) {
      const [X, Y] = w.colors, [a, b] = pick([[2, 3], [1, 3], [1, 2], [2, 2], [3, 2], [3, 1]]), all = Array.from({length: 8}, (_, m) => [m & 1, m >> 1 & 1, m >> 2 & 1]).filter(t => t.filter(v => !v).length <= a && t.filter(v => v).length <= b);
      // t[0] stands at the back and sees the other two; t[1] sees only t[2]
      const real = pick(all), same = (s, t, i) => s.slice(i + 1).join() === t.slice(i + 1).join(), knows = (t, W, i) => new Set(W.filter(s => same(s, t, i)).map(s => s[i])).size === 1; let W = all; const said = []; for (const i of [0, 1]) { const k = knows(real, W, i), now = W; said.push(k); W = now.filter(s => knows(s, now, i) === k); }
      const left = [...new Set(W.map(s => s[2]))], C = [X, Y], key = left.length > 1 ? 'That cannot be known' : big(C[left[0]]), pairs = L => [...new Set(L.map(s => `${C[s[1]]} and ${C[s[2]]}`))].join(', or '), first = all.filter(s => knows(s, all, 0) === said[0]);
      return {text: `${w.scene} ${big(NUM[a])} ${X} and ${NUM[b]} ${Y} ${w.what} are at hand, and everybody knows that. ${big(w.three)} sit one behind the other, each with one on the head. They see only who is in front of them. What is the first one wearing, who sees nobody?`, hint: 'What would the last one have to see, to be sure? And what does the one in the middle learn from that answer?', figure: rows([['Last', `“I ${said[0] ? 'know' : 'do not know'} what I am wearing.”`], ['Middle', `“Then I ${said[1] ? 'know it, too' : 'do not know it'}.”`.replace('know it, too', said[0] ? 'know it, too' : 'know what I am wearing')]]), options: [big(X), big(Y), 'That cannot be known'], key, words: true, real, a, b, said,
        no: () => `After the first sentence the middle one and the first one can only be wearing ${pairs(first)}. After the second one only ${pairs(W)} ${new Set(W.map(s => `${s[1]}${s[2]}`)).size > 1 ? 'are' : 'is'} left.`, yes: `Right. After the first sentence the middle and the front can only be ${pairs(first)}, and after the second only ${pairs(W)}.`};
    },
    /** The wolf, the goat and the cabbage, in all their disguises. */
    ferry(w) {
      for (;;) {
        const I = w.items, n = I.length, pairs = mix(I.flatMap((_, i) => I.slice(i + 1).map((_, k) => [i, i + 1 + k]))).slice(0, pick([1, 2, 2])), bad = (s, side) => pairs.some(([i, j]) => s[i] === side && s[j] === side), from = {}, start = '0'.repeat(n + 1), queue = [start]; from[start] = null;
        // the last digit is the boat; whoever is left on the other bank has to get on with each other
        while (queue.length) { const s = queue.shift(), me = s[n], to = me === '0' ? '1' : '0'; for (let i = -1; i < n; i++) { if (i >= 0 && s[i] !== me) continue; const t = [...s]; t[n] = to; if (i >= 0) t[i] = to; const k = t.join(''); if (k in from || bad(t, me)) continue; from[k] = [s, i]; queue.push(k); } }
        const end = '1'.repeat(n + 1); if (!from[end]) continue; const way = []; for (let s = end; from[s]; s = from[s][0]) way.unshift(from[s][1]); const key = way.length, tell = way.map((i, k) => k % 2 ? i < 0 ? 'back alone' : `back with ${I[i]}` : i < 0 ? 'across alone' : `across with ${I[i]}`).join(', ');
        return {text: `${w.scene} ${w.who} has to take ${I.slice(0, -1).join(', ')} and ${I[n - 1]} across. The boat carries ${w.who2 || 'the boatman'} and one of them, no more. ${pairs.map(([i, j]) => `${big(I[i])} and ${I[j]} must not be left alone together.`).join(' ')} How many times does the boat have to cross, at least, there and back counted separately?`, hint: 'May something also be taken back again?', figure: '', options: near(key, [key + 2, key - 2, 2 * n, 2 * n - 1, 2 * n + 1, n].filter(v => v !== key)).map(String), key: String(key), n, pairs, no: o => `Not ${o}. It goes like this: ${tell}. That makes ${key}.`, yes: `${key}: ${tell}.`};
      }
    },
    /** Two who lie on certain days. */
    days(w) {
      const D = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], [A, B] = w.names, m = v => (v + 7) % 7;
      for (;;) {
        const a = int(0, 6), b = m(a + int(2, 5)), L = [[a, a + 1, a + 2].map(m), [b, b + 1, b + 2].map(m)], lie = (i, d) => L[i].includes(m(d));
        const say = i => { const x = int(0, 6); return pick([['Yesterday was one of my lying days.', d => lie(i, d - 1)], ['Tomorrow is one of my lying days.', d => lie(i, d + 1)], ['Yesterday I told the truth.', d => !lie(i, d - 1)], ['Tomorrow I shall tell the truth.', d => !lie(i, d + 1)], [`Today is ${D[x]}.`, d => d === x], [`Yesterday was ${D[x]}.`, d => m(d - 1) === x], [`Tomorrow is ${D[x]}.`, d => m(d + 1) === x]]); };
        const said = [say(0), say(1)], good = D.map((_, d) => d).filter(d => said.every(([, f], i) => f(d) === !lie(i, d))); if (good.length !== 1 || said.every(([s]) => /^(Today|Yesterday was [A-Z]|Tomorrow is [A-Z])/.test(s))) continue; const key = D[good[0]], list = i => `${L[i].slice(0, 2).map(d => D[d]).join(', ')} and ${D[L[i][2]]}`;
        return {text: `${w.scene} ${big(A)} lies on ${list(0)}, and ${B} on ${list(1)}. On all other days they tell the truth. Today they speak. Which day is it?`, hint: 'Go through the week. On which days could each of them say that?', figure: rows(said.map(([s], i) => [big([A, B][i]), `“${s}”`])), options: D, key, words: true, said, L,
          no: o => { const d = D.indexOf(o), i = said.findIndex(([, f], i) => f(d) === lie(i, d)); return `Not on a ${o}. ${big([A, B][i])} ${lie(i, d) ? 'lies' : 'tells the truth'} on that day, and the sentence would be ${lie(i, d) ? 'true' : 'false'}.`; }, yes: `Right, it is ${key}. On no other day could both of them have said that.`};
      }
    },
    /** Whatever the spirit says is false. What is then true? */
    liar(w) {
      const q = Logic.lies(pick([0, 1])), right = q.list.find(o => o.ok).text;
      return {text: `${w.scene} “${q.q.said}” That is a lie, like everything ${w.he || 'it'} says. What is certainly true?`, hint: 'What is the least that has to be true, so that the sentence is false?', figure: '', options: q.list.map(o => o.text), key: right, words: true, q, no: () => `That does not follow. ${q.q.why}`, yes: `Right. ${q.q.why}`.replace('a liar of him', `a liar of ${w.him || 'it'}`).replace('he would', `${w.he || 'it'} would`).replace('He says', `${big(w.he || 'it')} says`)};
    },
    /** Which cards have to be turned? */
    cards(w) { const q = Logic.cards(); return {...q, text: `${w.scene} ${q.text.replace('The door claims', `${big(w.who)} ${w.verb || 'claims'}`).replace('whether it lies', 'whether that is a lie')}`}; },
    /** The old ones, which are asked in words. */
    old(w) {
      const [text, key, others, why] = pick(w.riddles); return {text: `“${text}”`, hint: w.hint || 'It is not a trick. It is only said in an unusual way.', figure: '', options: mix([key, ...others]), key, words: true, no: () => why, yes: why};
    }
  };
  const TIME = {order: 70, syllogism: 60, square: 60, bridge: 60, stroke: 55, coins: 50, nim: 45, scales: 50, doubling: 45, wedges: 50, jugs: 50, touch: 55, tune: 40, old: 40, knaves: 70, hidden: 70, culprit: 70, hats: 70, ferry: 70, days: 80, liar: 45, cards: 60};
  const make = (kind, words) => ({kind, ...KINDS[kind](words || {scene: '', items: [], things: []})});
  /** The same as three rings on the floor. Long answers are written beside the names of the rings. */
  function ask(kind, words, rugs, asks, say) {
    const q = make(kind, words), i = q.options.indexOf(q.key), list = mix([q.key, ...mix(q.options.filter((_, k) => k !== i)).slice(0, 2)]).map(o => ({text: o, ok: o === q.key, why: q.no(o)})); if (/^\d+$/.test(q.key)) list.sort((a, b) => a.text - b.text);
    const long = list.some(o => o.text.length > 13), figure = (q.figure || '') + (long ? `<ul class="said">${list.map((o, k) => `<li><b style="background:${rugs[k][1]}${rugs[k][1] === '#f4b93a' ? ';color:#1a1440;text-shadow:none' : ''}">${big(rugs[k][0])}</b><span>${o.text}</span></li>`).join('')}</ul>` : '');
    return {q, time: TIME[kind], title: asks, how: q.text, say, yes: q.yes, late: `Time. ${q.yes}`, figure, list: list.map((o, k) => ({...o, answer: o.text, text: long ? rugs[k][0] : o.text}))};
  }
  return {make, ask, KINDS: Object.keys(KINDS)};
})();
