// Riddles for the gates and the lords of the places abroad (realms.js). Every one is made up on the spot, and has exactly one right answer.
// make(kind, words) gives {text, hint, figure, options, key, no(option), yes}; ask(...) turns one into three rings on the floor.
const Puzzles = (() => {
  const pick = l => l[Math.floor(Math.random() * l.length)], int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), big = s => s[0].toUpperCase() + s.slice(1);
  const NUM = ["nenhum", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"], ORD = ["primeiro", "segundo", "terceiro", "quarto"], INK = '#0f1c56', BLUE = '#1f41b4', RED = '#e2382a';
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
        const right = pick(all), at = (p, i) => p.indexOf(i), clues = mix([0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].filter(j => j !== i).flatMap(j => [[`${big(L[i])} ${Pt.after(w.before, L[j])}.`, p => at(p, i) < at(p, j)], ...(i < j ? [[`${big(L[i])} e ${L[j]} são ${Pt.g(L[i], 'vizinhos', 'vizinhas')}.`, p => Math.abs(at(p, i) - at(p, j)) === 1], [`${big(L[i])} e ${L[j]} não são ${Pt.g(L[i], 'vizinhos', 'vizinhas')}.`, p => Math.abs(at(p, i) - at(p, j)) > 1]] : [])]).concat([[`${big(L[i])} não está em nenhuma das pontas.`, p => at(p, i) % 3 > 0], [`${big(L[i])} não está em ${ORD[at(right, i) ? 0 : 3]} lugar.`, p => at(p, i) !== (at(right, i) ? 0 : 3)]]))).filter(c => c[1](right)).slice(0, 4);
        const fits = l => all.filter(p => l.every(c => c[1](p))); if (fits(clues).length !== 1) continue; const said = clues.filter((c, i) => fits(clues.filter((_, k) => k !== i)).length > 1); if (fits(said).length !== 1 || said.length < 3) continue;
        const n = int(0, 3), key = big(L[right[n]]);
        return {text: `${w.line} Qual está em ${ORD[n]} lugar?`, hint: "Anote o que é certo e experimente o resto.", figure: rows(said.map((c, i) => [i + 1, c[0]])), options: L.map(big), key, words: true, said, n, perms: all, no: o => `Se ${L.find(s => big(s) === o) || o} estivesse em ${ORD[n]} lugar, nem todas as frases poderiam ser verdadeiras. A ordem é: ${right.map(i => L[i]).join(', ')}.`, yes: `Certo: ${right.map(i => L[i]).join(', ')}.`};
      }
    },
    /** What balances what. */
    scales(w) {
      const [A, B, C] = w.things, one = s => s[0], many = s => s[1];
      if (Math.random() < .5) { let p, q; do { p = int(3, 7); q = int(2, 5); } while (p * q % 2 || p * q / 2 < 4); const key = p * q / 2; return {text: `${w.scene} ${Pt.g(many(C), 'Quantos', 'Quantas')} ${many(C)} pesam o mesmo que ${Pt.um(one(A))}?`, hint: `Primeiro descubra quanto pesam ${Pt.n(2, many(A))}, em ${many(C)}.`, figure: rows([['=', `${big(Pt.n(2, many(A)))} pesam o mesmo que ${Pt.n(p, many(B))}.`], ['=', `${big(Pt.um((one(B))))} pesa o mesmo que ${Pt.n((NUM[q]), (many(C)))}.`]]), options: near(key, [p * q, p + q, key - 2]).map(String), key: String(key), facts: [p, q, 0], no: o => `Não ${o}. ${big(Pt.n(2, many(A)))} são ${Pt.n(p, many(B))}, e isso dá ${p * q} ${many(C)}. Então cada ${one(A)} vale ${key}.`, yes: `${big(Pt.n(2, many(A)))} são ${p * q} ${many(C)}, então cada ${one(A)} vale ${key}. A balança para.`}; }
      const m = int(2, 4), b = int(2, 5), k = (m + 1) * b, key = m * b; return {text: `${w.scene} ${Pt.g(many(C), 'Quantos', 'Quantas')} ${many(C)} pesam o mesmo que ${Pt.um(one(A))}?`, hint: `Ponha ${Pt.n(m, many(B))} no lugar ${Pt.g(one(A), 'do', 'da')} ${one(A)}.`, figure: rows([['=', `${big(Pt.um(one(A)))} mais ${Pt.um(one(B))} pesam o mesmo que ${k} ${many(C)}.`], ['=', `${big(Pt.um((one(A))))} pesa o mesmo que ${Pt.n((NUM[m]), (many(B)))}.`]]), options: near(key, [k, b, k - m, k / 2]).map(String), key: String(key), facts: [m, k, 1], no: o => `Não ${o}. ${big(Pt.um(one(A)))} e ${Pt.um(one(B))} são ${m + 1} ${many(B)}, e isso dá ${k} ${many(C)}. Então ${Pt.um(one(B))} vale ${b}, e ${Pt.um(one(A))} vale ${key}.`, yes: `${big(Pt.um(one(B)))} vale ${b} ${many(C)}; então ${Pt.um(one(A))} vale ${m} vezes ${b}, e isso dá ${key}.`};
    },
    /** A magic square with holes in it. */
    square(w) {
      const F = [[1, 1, 0], [1, -1, -1], [1, 0, 1], [1, -1, 1], [1, 0, 0], [1, 1, -1], [1, 0, -1], [1, 1, 1], [1, -1, 0]], det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      for (;;) {
        const x = int(1, 6), y = int(1, 6), m = int(x + y + 1, x + y + 9), v = F.map(f => f[0] * m + f[1] * x + f[2] * y); if (new Set(v).size < 9) continue; const cells = mix([0, 1, 2, 3, 4, 5, 6, 7, 8]), shown = cells.slice(0, 4), t = cells[4]; if (![0, 1, 2, 3].some(i => { const [a, b, c] = shown.filter((_, k) => k !== i); return det(F[a], F[b], F[c]); })) continue;
        // there has to be a first step: a line with two known numbers, once the sum is known
        const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], know = new Set(shown); for (let go = true; go;) { go = false; for (const l of LINES) { const left = l.filter(i => !know.has(i)); if (left.length === 1) { know.add(left[0]); go = true; } } } if (!know.has(t)) continue;
        const key = v[t], sum = 3 * m;
        return {text: `${w.scene} Cada linha, cada coluna e as duas diagonais têm a mesma soma: ${sum}. Que número está no ponto de interrogação?`, hint: "Procure uma linha em que falte só um número.", figure: svg(186, 186, "Um quadrado de nove casas", v.map((n, i) => `<g transform="translate(${3 + i % 3 * 60} ${3 + Math.floor(i / 3) * 60})"><rect width="60" height="60" fill="${i === t ? '#ffd9c8' : '#fffaf0'}" stroke="${BLUE}" stroke-width="2.5"/><text x="30" y="41" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="${i === t ? RED : INK}">${i === t ? '?' : shown.includes(i) ? n : ''}</text></g>`).join('')), options: near(key, [v[cells[5]], v[cells[6]], v[cells[7]]]).map(String), key: String(key), v, shown, t, sum, no: o => `Com ${o} ali, alguma linha não daria ${sum}. É ${key}.`, yes: `${key}. Todas as linhas dão ${sum}.`};
      }
    },
    /** What comes next. */
    tune(w) {
      const a = int(1, 6), d = int(2, 7), R = [() => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] + d); return [l, `sobe ${d} a cada vez`]; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] + d + i); return [l, `os passos são ${d}, ${d + 1}, ${d + 2} e assim por diante, sempre um a mais`]; }, () => { const b = a + int(1, 4), l = [a, b]; for (let i = 0; i < 5; i++) l.push(l[i] + l[i + 1]); return [l, "cada número é a soma dos dois anteriores"]; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] * 2 + 1); return [l, "cada um é o dobro do anterior, mais um"]; }, () => { const u = d + 2, v = int(1, d), l = [a]; for (let i = 0; i < 6; i++) l.push(l[i] + (i % 2 ? -v : u)); return [l, `sobe ${u} e desce ${v}, alternando`]; }, () => { const s = int(1, 3), c = int(0, 5), l = [0, 1, 2, 3, 4, 5].map(i => (s + i) ** 2 + c); return [l, c ? `são os quadrados, cada um com ${c} a mais` : "são os quadrados"]; }, () => { const l = [a]; for (let i = 0; i < 5; i++) l.push(l[i] * 2 - 1 + (a < 2 ? 1 : 0)); return [l, a < 2 ? "cada um é o dobro do anterior" : "cada um é o dobro do anterior, menos um"]; }];
      const [l, why] = pick(R)(), key = l.pop(), last = l[l.length - 1], step = last - l[l.length - 2];
      return {text: `${w.scene} O que vem depois?`, hint: "Olhe os passos de um para o outro.", figure: `<p class="tune">${l.join(', ')}, <b>?</b></p>`, options: near(key, [last + Math.abs(step), key + d, key - 1, key + 1, 2 * last].filter(n => n !== key)).map(String), key: String(key), l, no: o => `Não ${o}. ${big(why)}: ${key}.`, yes: `${key}: ${why}.`};
    },
    /** Which figure can be drawn without lifting the hand? */
    stroke(w) {
      const P = [[14, 14], [62, 14], [14, 62], [62, 62], [38, 38], [38, 4]], figure = n => { const e = []; const have = (i, j) => e.some(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j)); for (let i = 1; i < 6; i++) { const j = int(0, i - 1); e.push([j, i]); } while (e.length < n) { const i = int(0, 5), j = int(0, 5); if (i !== j && !have(i, j)) e.push([Math.min(i, j), Math.max(i, j)]); } return e; }, odd = e => P.filter((_, i) => e.filter(([a, b]) => a === i || b === i).length % 2).length;
      const list = []; while (list.length < 4) { const e = figure(int(8, 10)), o = odd(e); if (list.length ? o > 2 : o <= 2) list.push({e, o}); } const L = mix(list), names = ['A', 'B', 'C', 'D'], key = names[L.findIndex(f => f.o <= 2)];
      return {text: `${w.scene} Só uma das quatro figuras pode ser desenhada de uma vez, sem levantar a mão e sem passar duas vezes pelo mesmo traço. Qual?`, hint: "Conte os traços em cada ponto. Onde o número é ímpar, é preciso começar ou parar.", figure: svg(340, 100, "Quatro figuras de pontos e traços, de A a D", L.map((f, i) => `<g transform="translate(${4 + i * 84} 2)"><g stroke="${BLUE}" stroke-width="2.6" stroke-linecap="round">${f.e.map(([a, b]) => `<path d="M${P[a].join(' ')}L${P[b].join(' ')}"/>`).join('')}</g><g fill="${RED}">${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}</g><text x="38" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-weight="bold" fill="${INK}">${names[i]}</text></g>`).join('')), options: names, key, L, no: o => `Em ${o}, ${NUM[L[names.indexOf(o)].o]} pontos têm um número ímpar de traços, e no máximo dois podem ter. Era ${key}.`, yes: `${key} tem ${L[names.indexOf(key)].o ? "só dois pontos com um número ímpar de traços: um para começar e um para parar" : "um número par de traços em todos os pontos"}.`};
    },
    /** All, some, none: which sentence follows? */
    syllogism(w) {
      const [A, B, C, D] = pick(w.classes), long = Math.random() < .5, S = long ? [A, B, C, D] : [A, B, C], n = S.length, forms = {all: (i, j) => ({text: `${Pt.g(S[i], 'Todos os', 'Todas as')} ${S[i]} são ${S[j]}.`, holds: T => T.every(t => !(t >> i & 1) || t >> j & 1)}), no: (i, j) => ({text: `Entre ${Pt.g(S[i], 'os', 'as')} ${S[i]} não há ${S[j]}.`, holds: T => T.every(t => !(t >> i & 1 && t >> j & 1))}), some: (i, j) => ({text: `Há ${S[j]} entre ${Pt.g(S[i], 'os', 'as')} ${S[i]}.`, holds: T => T.some(t => t >> i & 1 && t >> j & 1)})};
      const e = n - 1, said = [...Array.from({length: n - 2}, (_, i) => forms.all(i, i + 1)), Math.random() < .5 ? forms.all(e - 1, e) : Math.random() < .5 ? forms.no(e - 1, e) : forms.no(e, e - 1)];
      // a sentence about all or none follows if no kind of thing that the premises allow breaks it; one about some never does
      const left = Array.from({length: 2 ** n}, (_, t) => t).filter(t => said.every(s => s.holds([t]))), follows = s => !s.some && s.holds(left), all = [forms.all(0, e), forms.no(0, e), forms.no(e, 0), forms.all(e, 0), forms.all(1, 0), {...forms.some(0, e), some: true}, {...forms.some(e, 0), some: true}], good = all.filter(follows), bad = all.filter(s => !follows(s)), right = pick(good), options = mix([right, ...mix(bad).slice(0, 3)]);
      return {text: `${w.scene} O que então tem de ser verdade?`, hint: "Só conta o que se segue das frases. Não importa se elas fazem sentido.", figure: rows(said.map((s, i) => [i + 1, s.text])), options: options.map(s => s.text.slice(0, -1)), key: right.text.slice(0, -1), words: true, said, all, n, no: () => `Isso não se segue. O que se segue é: ${right.text}`, yes: `Certo. ${right.text}`};
    },
    /** Wedges in clay: ones, tens, and sixties. */
    wedges(w) {
      const a = int(1, 5), b = pick([int(11, 19), int(21, 35), int(41, 54), int(2, 9)]), key = 60 * a + b, one = (x, y) => `<path d="M${x} ${y}h11l-5.500 8z M${x + 4.6} ${y + 6}h1.800v14h-1.800z"/>`, ten = (x, y) => `<path d="M${x + 14} ${y}L${x} ${y + 10}L${x + 14} ${y + 20}L${x + 8} ${y + 10}z"/>`;
      const digit = (n, x) => { const t = Math.floor(n / 10), o = n % 10; let s = ''; for (let i = 0; i < t; i++) s += ten(x + i % 3 * 15, 20 + Math.floor(i / 3) * 24); const X = x + Math.min(3, t) * 15 + (t ? 6 : 0); for (let i = 0; i < o; i++) s += one(X + i % 3 * 13, (o > 6 ? 8 : o > 3 ? 20 : 32) + Math.floor(i / 3) * 23); return s; };
      return {text: `${w.scene} Que número é este?`, hint: "Uma cunha vale um, e um canto vale dez. Depois de cinquenta e nove, começa-se de novo, uma casa mais à esquerda: ali cada cunha vale sessenta.", figure: svg(220, 86, "Um número em cunhas, em duas casas", `<rect x="2" y="2" width="216" height="82" rx="14" fill="#e2b98a" stroke="#8a5a33" stroke-width="3"/><g fill="#5a3018">${digit(a, 26)}${digit(b, 108)}</g>`), options: near(key, [10 * a + b, a + b, 60 * a + b + 60, 60 * a + b - 10, 60 * b + a, 100 * a + b]).map(String), key: String(key), a, b, no: o => `Não ${o}. À esquerda há ${a} vezes sessenta, à direita ${b}: ${60 * a} e ${b} são ${key}.`, yes: `${a} vezes sessenta, mais ${b}: ${key}.`};
    },
    /** Multiplying as the scribes did: by doubling, and by marking the right rows. */
    doubling(w) {
      const m = pick([5, 6, 7, 9, 10, 11, 13, 14, 19, 21, 22, 25, 26]), n = int(12, 38), R = [1, 2, 4, 8, 16].filter(p => p <= m), set = v => R.filter(p => v & p), say = v => set(v).join(', '), key = say(m), others = mix(Array.from({length: 2 ** R.length - 1}, (_, i) => i + 1).filter(v => v !== m && Math.abs(set(v).length - set(m).length) < 2)).slice(0, 3);
      return {text: `${w.scene} O escriba quer saber quanto é ${m} vezes ${n}. Ele escreve 1 e ${n}, dobra os dois de novo e de novo, marca algumas linhas e soma o que está à direita delas. Que linhas ele marca?`, hint: `Os números da esquerda precisam somar ${m}.`, figure: `<table class="ledger">${R.map(p => `<tr><td>${p}</td><td>${p * n}</td></tr>`).join('')}</table>`, options: mix([m, ...others]).map(say), key, words: true, m, n, no: o => `${o.split(', ').join(' + ')} é ${o.split(', ').reduce((s, v) => s + +v, 0)}, e não ${m}. É preciso ${set(m).join(' + ')}.`, yes: `${set(m).join(' + ')} é ${m}, então ${set(m).map(p => p * n).join(' + ')} é ${m * n}.`};
    },
    /** One false coin among many. */
    coins(w) {
      const n = pick([int(4, 9), int(10, 27), int(28, 80)]), key = Math.ceil(Math.log(n) / Math.log(3) - 1e-9);
      return {text: `${w.scene} São ${n}, com a mesma aparência, mas uma unidade pesa um pouco menos que as outras. Você tem uma balança de dois pratos, sem pesos. Quantas pesagens bastam, com esperteza e sem sorte?`, hint: "Não faça dois montes. Faça três.", figure: '', options: near(key, [key + 1, key + 2, key - 1, Math.floor(n / 2) > 5 ? Math.floor(n / 2) : 5]).map(String), key: String(key), n, no: o => +o < key ? `${big(Pt.n(+o, +o === 1 ? 'pesagem distingue' : 'pesagens distinguem'))} no máximo ${3 ** +o}, e aqui são ${n}. É preciso fazer ${key}.` : `Bastam menos: ${key}. Com três montes, cada pesagem deixa só um terço.`, yes: `${key}. Cada pesagem deixa um terço, e ${n} não passa de ${3 ** key}.`};
    },
    /** Whoever takes the last one wins. */
    nim(w) {
      const k = int(3, 5), r = int(1, k), n = (k + 1) * int(2, 5) + r;
      return {text: `${w.scene} No chão há ${n} ${w.what}. Você tira de 1 a ${k}, depois é a vez do outro, e assim por diante. Ganha quem esvaziar o chão. Você começa. Quantos você tira?`, hint: `O que você precisa deixar para ter resposta a cada jogada do outro? Comece com ${k + 1}.`, figure: '', options: Array.from({length: k}, (_, i) => String(i + 1)), key: String(r), n, k, no: o => `Assim ficam ${n - o}, e agora o outro pode deixar ${n - o - (n - o) % (k + 1) || 0}, que é múltiplo de ${k + 1}. Era isso que você devia ter feito, tirando ${r}.`, yes: `Assim ficam ${n - r}, um múltiplo de ${k + 1}. Tire o outro o que tirar, você completa ${k + 1}.`};
    },
    /** Four have to cross, with one light. */
    bridge(w) {
      const t = [int(1, 2)]; t.push(t[0] + int(1, 2)); t.push(t[1] + int(2, 5)); t.push(t[2] + int(1, 4)); const [a, b, c, d] = t, one = 2 * a + b + c + d, two = a + 3 * b + d, key = Math.min(one, two), by = two < one ? "Os dois rápidos vão primeiro, e um deles traz a luz de volta. Depois os dois lentos vão juntos, e o outro rápido traz a luz." : "O mais rápido leva os outros, um por um, e traz a luz de volta.";
      return {text: `${w.scene} Os tempos são de ${a}, ${b}, ${c} e ${d} minutos. No máximo dois atravessam juntos, no passo do mais lento, e alguém tem de trazer a luz de volta. Quantos minutos leva, no melhor caso?`, hint: "O mais rápido precisa ir sempre junto? Experimente mandar os dois mais lentos de uma vez.", figure: '', options: near(key, [one, two, key - 1, key + 1, a + b + c + d]).map(String), key: String(key), t, no: o => `${+o < key ? "Isso não é possível." : "Dá para fazer mais depressa."} ${by} Isso dá ${key}.`, yes: `${key} minutos. ${by}`};
    },
    /** Two measures, and what can be measured with them. */
    jugs(w) {
      for (;;) {
        const g = int(2, 5), p = int(2, 5), q = int(2, 6), a = g * p, b = g * q; if (p >= q || [2, 3, 4, 5].some(k => p % k === 0 && q % k === 0)) continue; const key = g * int(2, p + q), wrong = mix([key - 2, key - 1, key + 1, key + 2, key + 3, key - 3].filter(v => v > 0 && v % g)); if (key === a || key === b || key === a + b || wrong.length < 3) continue;
        return {text: `${w.scene} Você tem uma medida de ${a} e uma medida de ${b}, sem marcas. Pode encher, esvaziar e despejar de uma na outra quantas vezes quiser. Qual destas quantidades dá para juntar ${Pt.g(w.into, 'no', 'na')} ${w.into}?`, hint: `O que ${a} e ${b} têm em comum?`, figure: '', options: [key, ...wrong.slice(0, 3)].sort((x, y) => x - y).map(String), key: String(key), a, b, no: o => `${a} e ${b} são múltiplos de ${g}, e por isso tudo o que você consegue despejar também é. ${o} não é. ${key} é.`, yes: `${key} é múltiplo de ${g}, como ${a} e ${b}. Nada mais pode sair daí.`};
      }
    },
    /** From the temple walls: circles that touch, and a circle in a triangle. */
    touch(w) {
      if (Math.random() < .5) { const m = int(1, 3), n = m + int(1, 2), k = pick([1, 1, 2, 4]), r = n * n * k, s = m * m * k, key = 2 * m * n * k, f = 46 / r, R = 46, S = Math.max(4, s * f), D = 2 * Math.sqrt(R * S), x = 60, X = x + D;
        return {text: `${w.scene} Dois círculos estão sobre uma reta e se tocam. Os raios são ${s} e ${r}. Qual é a distância entre os dois pontos em que eles tocam a reta?`, hint: "Ligue os dois centros e procure um triângulo retângulo.", figure: svg(220, 112, "Dois círculos sobre uma reta, encostados um no outro", `<g fill="#dfe8fb" stroke="${BLUE}" stroke-width="2.200"><path d="M4 100H216"/><circle cx="${x}" cy="${100 - R}" r="${R}"/><circle cx="${X.toFixed(1)}" cy="${(100 - S).toFixed(1)}" r="${S.toFixed(1)}"/></g><path d="M${x} 106H${X.toFixed(1)}" stroke="${RED}" stroke-width="3"/><g font-family="Georgia,serif" font-size="16" fill="${INK}" text-anchor="middle"><text x="${x}" y="${105 - R}">${r}</text><text x="${(X + S + 14).toFixed(1)}" y="92">${s}</text></g>`), options: near(key, [r + s, r - s, key + m, key + 2, key - 2, 2 * key]).map(String), key: String(key), r, s, no: o => `Não ${o}. Os centros estão a uma distância de ${r + s}, e um fica ${r - s} mais alto. ${r + s}² − ${r - s}² é ${key}².`, yes: `${r + s}² − ${r - s}² é ${key * key}, e isso é ${key}².`}; }
      const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]), k = a > 5 ? 1 : int(1, 4), [A, B, H] = [a * k, b * k, c * k], key = A + B - H, f = 150 / B, y = 100 - Math.min(92, A * f), rr = key / 2 * Math.min(f, 92 / A);
      return {text: `${w.scene} Um triângulo retângulo tem os lados ${A}, ${B} e ${H}. Dentro dele há um círculo que toca os três. Qual é a largura do círculo, de um lado ao outro?`, hint: "De cada canto, os dois caminhos até o círculo têm o mesmo comprimento.", figure: svg(200, 116, "Um triângulo retângulo com um círculo dentro", `<path d="M20 100H170L20 ${y.toFixed(1)}Z" fill="#dfe8fb" stroke="${BLUE}" stroke-width="2.400"/><circle cx="${(20 + rr).toFixed(1)}" cy="${(100 - rr).toFixed(1)}" r="${rr.toFixed(1)}" fill="#ffd9c8" stroke="${RED}" stroke-width="2.200"/><g font-family="Georgia,serif" font-size="15" fill="${INK}" text-anchor="middle"><text x="96" y="114">${B}</text><text x="9" y="${((100 + y) / 2 + 5).toFixed(1)}">${A}</text><text x="112" y="${((100 + y) / 2 - 6).toFixed(1)}">${H}</text></g>`), options: near(key, [key / 2, A, B - A, key + 2, H - A]).map(String), key: String(key), tri: [A, B, H], no: o => `Não ${o}. Os dois lados menores juntos são ${A + B}. Tire o maior, e o que sobra é a largura: ${key}.`, yes: `${A} + ${B} − ${H} é ${key}.`};
    },
    // ---------------------------------------------------------------- what the spirits ask (spirits.js): who lies, and what follows from it
    /** Each of them always tells the truth, or always lies. */
    knaves(w) {
      const N = w.names, n = N.length, all = Array.from({length: 2 ** n}, (_, m) => N.map((_, i) => !!(m >> i & 1))), count = t => t.filter(Boolean).length, group = t => { const l = N.filter((_, i) => t[i]); return l.length === 0 ? "Ninguém" : l.length === n ? "Todo mundo" : l.length === 1 ? `Só ${l[0]}` : `${big(l.slice(0, -1).join(', '))} e ${l[l.length - 1]}`; };
      const spoken = i => { const [j, k] = mix(N.map((_, a) => a).filter(a => a !== i)), J = N[j], K = N[k]; return [[`${big(J)} mente.`, t => !t[j]], [`${big(J)} diz a verdade.`, t => t[j]], [`${big(J)} e ${K} são da mesma espécie.`, t => t[j] === t[k]], [`${big(J)} e ${K} não são da mesma espécie.`, t => t[j] !== t[k]], ["Exatamente um de nós diz a verdade.", t => count(t) === 1], ["Exatamente dois de nós dizem a verdade.", t => count(t) === 2], [`Se ${J} diz a verdade, ${K} também diz.`, t => !t[j] || t[k]], [`${big(J)} mente, ou ${K} mente, ou os dois.`, t => !t[j] || !t[k]], ["Todos nós mentimos.", t => !count(t)]]; };
      for (;;) {
        const said = N.map((_, i) => pick(spoken(i))), good = all.filter(t => said.every(([, f], i) => f(t) === t[i])); if (good.length !== 1 || new Set(said.map(s => s[0])).size < n) continue; const t = good[0], key = group(t), options = n < 4 ? all.map(group) : mix([key, ...mix(all.filter(a => a !== t && Math.abs(count(a) - count(t)) < 2)).slice(0, 5).map(group)]);
        return {text: `${w.scene} Cada um sempre diz a verdade ou sempre mente. Quem diz a verdade?`, hint: "Suponha que um deles diz a verdade e veja o que se segue.", figure: rows(said.map(([s], i) => [big(N[i]), `“${s}”`])), options, key, words: true, said, worlds: all, t,
          no: o => { const a = all.find(a => group(a) === o), i = said.findIndex(([, f], i) => f(a) !== a[i]); return `“${o}” não pode ser. ${big(N[i])} ${a[i] ? "diria a verdade" : "mentiria"}, e mesmo assim essa frase seria ${a[i] ? "falsa" : "verdadeira"}.`; }, yes: `Certo: ${key[0].toLowerCase() + key.slice(1) === "ninguém" ? "aqui ninguém diz a verdade" : N.filter((_, i) => t[i]).join(" e ")}.`};
      }
    },
    /** Something is hidden in one of four places, and only so many of the sentences are true. */
    hidden(w) {
      const S = w.spots, I = [0, 1, 2, 3];
      for (;;) {
        const plain = i => { const [j, k] = mix(I.filter(n => n !== i)), J = S[j], K = S[k]; return pick([["Está aqui.", p => p === i], ["Não está aqui.", p => p !== i], [`Está ${J}.`, p => p === j], [`Não está ${J}.`, p => p !== j], [`Está ${J} ou ${K}.`, p => p === j || p === k], [`Não está aqui nem ${J}.`, p => p !== i && p !== j]]); };
        const said = I.map(plain), i = pick(I), j = pick(I.filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = Math.random() < .5 ? [`O número ${j + 1} é verdadeiro.`, f] : [`O número ${j + 1} é falso.`, p => !f(p)];
        const k = pick([1, 1, 2, 3]), truths = p => said.filter(([, g]) => g(p)).length, good = I.filter(p => truths(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 4) continue;
        return {text: `${w.scene} Em cada lugar há um bilhete. ${k > 1 ? `Exatamente ${NUM[k]} dos bilhetes são verdadeiros` : "Exatamente um dos bilhetes é verdadeiro"}. Onde está ${w.thing}?`, hint: "Examine os lugares um por um: se estivesse ali, quantos bilhetes seriam verdadeiros?", figure: rows(said.map(([s], i) => [i + 1, `<i>${big(S[i])}:</i> ${s}`])), options: S.map(big), key: big(S[good[0]]), words: true, said, k,
          no: o => { const t = truths(S.findIndex(s => big(s) === o)); return `Se estivesse ${o[0].toLowerCase() + o.slice(1)}, ${t ? `${NUM[t]} dos bilhetes ${t > 1 ? 'seriam verdadeiros' : 'seria verdadeiro'}` : "nenhum dos bilhetes seria verdadeiro"}, e não ${NUM[k]}.`; }, yes: `Certo: ${S[good[0]]}. Só assim ${k > 1 ? `exatamente ${NUM[k]} dos bilhetes são verdadeiros` : "exatamente um dos bilhetes é verdadeiro"}.`};
      }
    },
    /** One of four has done it, and only one of them lies, or only one does not. */
    culprit(w) {
      const N = w.names, I = [0, 1, 2, 3];
      for (;;) {
        const plain = i => { const [j, k] = mix(I.filter(n => n !== i)), J = N[j], K = N[k]; return pick([["Não fui eu.", p => p !== i], ["Não fui eu.", p => p !== i], [`Foi ${J}.`, p => p === j], [`Foi ${J}.`, p => p === j], [`Não foi ${J}.`, p => p !== j], [`Foi ${J} ou ${K}.`, p => p === j || p === k], [`Não foi ${J} nem ${K}.`, p => p !== j && p !== k]]); };
        const said = I.map(plain), i = pick(I), j = pick(I.filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = [`${big(N[j])} está mentindo.`, p => !f(p)];
        const k = pick([1, 3]), truths = p => said.filter(([, g]) => g(p)).length, good = I.filter(p => truths(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 3) continue; const g = good[0];
        return {text: `${w.scene} Um destes quatro ${w.deed}, e ${k === 1 ? "só um deles diz a verdade" : "só um deles mente"}. Quem foi?`, hint: "Suponha que foi o primeiro. Quantos diriam então a verdade? Depois o seguinte.", figure: rows(said.map(([s], i) => [big(N[i]), `“${s}”`])), options: N.map(big), key: big(N[g]), words: true, said, k,
          no: o => { const t = truths(N.findIndex(n => big(n) === o)); return `Se tivesse sido ${N.find(n => big(n) === o)}, ${t === 0 ? 'ninguém diria' : t === 1 ? 'só um diria' : t === 4 ? 'todos diriam' : NUM[t] + ' diriam'} a verdade.`; }, yes: `Certo, foi ${N[g]}. ${k === 1 ? "E só" : "E só"} ${N[said.findIndex(([, f]) => f(g) === (k === 1))]} ${k === 1 ? "disse a verdade" : "mentiu"}.`};
      }
    },
    /** Three in a row, and nobody sees what they themselves are wearing. */
    hats(w) {
      const [X, Y] = w.colors, [a, b] = pick([[2, 3], [1, 3], [1, 2], [2, 2], [3, 2], [3, 1]]), all = Array.from({length: 8}, (_, m) => [m & 1, m >> 1 & 1, m >> 2 & 1]).filter(t => t.filter(v => !v).length <= a && t.filter(v => v).length <= b);
      // t[0] stands at the back and sees the other two; t[1] sees only t[2]
      const real = pick(all), same = (s, t, i) => s.slice(i + 1).join() === t.slice(i + 1).join(), knows = (t, W, i) => new Set(W.filter(s => same(s, t, i)).map(s => s[i])).size === 1; let W = all; const said = []; for (const i of [0, 1]) { const k = knows(real, W, i), now = W; said.push(k); W = now.filter(s => knows(s, now, i) === k); }
      const left = [...new Set(W.map(s => s[2]))], C = [X, Y], key = left.length > 1 ? "Não dá para saber" : big(C[left[0]]), pairs = L => [...new Set(L.map(s => `${C[s[1]]} e ${C[s[2]]}`))].join(", ou então "), first = all.filter(s => knows(s, all, 0) === said[0]);
      return {text: `${w.scene} Todos sabem que há ${a + b} ${w.what}: ${NUM[a]} ${a > 1 ? Pt.pl(X) : X} e ${NUM[b]} ${b > 1 ? Pt.pl(Y) : Y}. ${big(w.three)} estão em fila, cada pessoa com um na cabeça, e só dá para ver quem está na frente. De que cor é o da primeira pessoa, que não vê ninguém?`, hint: "O que a última pessoa precisaria ver para ter certeza? E o que a do meio aprende com essa resposta?", figure: rows([["Atrás", `“Eu ${said[0] ? "sei" : "não sei"} a cor do meu.”`], ["No meio", `“Então eu ${said[1] ? "também sei" : "não sei"}.”`.replace("também sei", said[0] ? "também sei" : "também sei")]]), options: [big(X), big(Y), "Não dá para saber"], key, words: true, real, a, b, said,
        no: () => `Depois da primeira frase, o do meio e o da frente só podem ser ${pairs(first)}. Depois da segunda, sobra só ${pairs(W)}.`, yes: `Certo. Depois da primeira frase, o do meio e o da frente só podem ser ${pairs(first)}, e depois da segunda, só ${pairs(W)}.`};
    },
    /** The wolf, the goat and the cabbage, in all their disguises. */
    ferry(w) {
      for (;;) {
        const I = w.items, n = I.length, pairs = mix(I.flatMap((_, i) => I.slice(i + 1).map((_, k) => [i, i + 1 + k]))).slice(0, pick([1, 2, 2])), bad = (s, side) => pairs.some(([i, j]) => s[i] === side && s[j] === side), from = {}, start = '0'.repeat(n + 1), queue = [start]; from[start] = null;
        // the last digit is the boat; whoever is left on the other bank has to get on with each other
        while (queue.length) { const s = queue.shift(), me = s[n], to = me === '0' ? '1' : '0'; for (let i = -1; i < n; i++) { if (i >= 0 && s[i] !== me) continue; const t = [...s]; t[n] = to; if (i >= 0) t[i] = to; const k = t.join(''); if (k in from || bad(t, me)) continue; from[k] = [s, i]; queue.push(k); } }
        const end = '1'.repeat(n + 1); if (!from[end]) continue; const way = []; for (let s = end; from[s]; s = from[s][0]) way.unshift(from[s][1]); const key = way.length, tell = way.map((i, k) => k % 2 ? i < 0 ? "volta sem nada" : `volta com ${I[i]}` : i < 0 ? "ida sem nada" : `ida com ${I[i]}`).join(', ');
        return {text: `${w.scene} ${w.who} precisa levar ${I.slice(0, -1).join(', ')} e ${I[n - 1]} para o outro lado. No barco cabem ${w.who2 || "o barqueiro"} e mais um, não mais. ${pairs.map(([i, j]) => `${big(I[i])} e ${I[j]} não podem ficar a sós.`).join(' ')} Quantas vezes o barco precisa atravessar, no mínimo, contando ida e volta separadamente?`, hint: "Será que dá para trazer alguma coisa de volta?", figure: '', options: near(key, [key + 2, key - 2, 2 * n, 2 * n - 1, 2 * n + 1, n].filter(v => v !== key)).map(String), key: String(key), n, pairs, no: o => `Não ${o}. É assim: ${tell}. Isso dá ${key}.`, yes: `${key}: ${tell}.`};
      }
    },
    /** Two who lie on certain days. */
    days(w) {
      const D = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"], [A, B] = w.names, m = v => (v + 7) % 7;
      for (;;) {
        const a = int(0, 6), b = m(a + int(2, 5)), L = [[a, a + 1, a + 2].map(m), [b, b + 1, b + 2].map(m)], lie = (i, d) => L[i].includes(m(d));
        const say = i => { const x = int(0, 6); return pick([["Ontem foi um dos meus dias de mentir.", d => lie(i, d - 1)], ["Amanhã é um dos meus dias de mentir.", d => lie(i, d + 1)], ["Ontem eu disse a verdade.", d => !lie(i, d - 1)], ["Amanhã vou dizer a verdade.", d => !lie(i, d + 1)], [`Hoje é ${D[x]}.`, d => d === x], [`Ontem foi ${D[x]}.`, d => m(d - 1) === x], [`Amanhã é ${D[x]}.`, d => m(d + 1) === x]]); };
        const said = [say(0), say(1)], good = D.map((_, d) => d).filter(d => said.every(([, f], i) => f(d) === !lie(i, d))); if (good.length !== 1 || said.every(([s]) => /^(Hoje|(Ontem foi|Amanhã é) (seg|ter|qua|qui|sex|sáb|dom))/.test(s))) continue; const key = D[good[0]], list = i => `${L[i].slice(0, 2).map(d => D[d]).join(', ')} e ${D[L[i][2]]}`;
        return {text: `${w.scene} ${big(A)} mente nestes dias: ${list(0)}. ${big(B)} mente nestes: ${list(1)}. Em todos os outros dias, dizem a verdade. Hoje os dois falam. Que dia é hoje?`, hint: "Percorra a semana. Em que dias cada um deles poderia dizer isso?", figure: rows(said.map(([s], i) => [big([A, B][i]), `“${s}”`])), options: D, key, words: true, said, L,
          no: o => { const d = D.indexOf(o), i = said.findIndex(([, f], i) => f(d) === lie(i, d)); return `Não pode ser ${o}. Nesse dia ${[A, B][i]} ${lie(i, d) ? "mente" : "diz a verdade"}, e a frase seria ${lie(i, d) ? "verdadeira" : "falsa"}.`; }, yes: `Certo, é ${key}. Em nenhum outro dia os dois poderiam ter dito isso.`};
      }
    },
    /** Whatever the spirit says is false. What is then true? */
    liar(w) {
      const q = Logic.lies(pick([0, 1])), right = q.list.find(o => o.ok).text;
      return {text: `${w.scene} “${q.q.said}” É mentira, como tudo o que se ouve aqui. O que é verdade com certeza?`, hint: "Qual é o mínimo que precisa ser verdade para que a frase seja falsa?", figure: '', options: q.list.map(o => o.text), key: right, words: true, q, no: () => `Isso não se segue. ${q.q.why}`, yes: `Certo. ${q.q.why}`.replace("a liar of him", `a liar of ${w.him || 'it'}`).replace("he would", `${w.he || 'it'} would`).replace("He says", `${big(w.he || 'it')} says`)};
    },
    /** Which cards have to be turned? */
    cards(w) { const q = Logic.cards(); return {...q, text: `${w.scene} ${q.text.replace("A porta afirma", `${big(w.who)} ${w.verb || "afirma"}`).replace("se ela mente", "se é mentira")}`}; },
    /** The old ones, which are asked in words. */
    old(w) {
      const [text, key, others, why] = pick(w.riddles); return {text: `“${text}”`, hint: w.hint || "Não é uma pegadinha. Só foi dito de um jeito diferente.", figure: '', options: mix([key, ...others]), key, words: true, no: () => why, yes: why};
    }
  };
  const TIME = {order: 70, syllogism: 60, square: 60, bridge: 60, stroke: 55, coins: 50, nim: 45, scales: 50, doubling: 45, wedges: 50, jugs: 50, touch: 55, tune: 40, old: 40, knaves: 70, hidden: 70, culprit: 70, hats: 70, ferry: 70, days: 80, liar: 45, cards: 60};
  const make = (kind, words) => ({kind, ...KINDS[kind](words || {scene: '', items: [], things: []})});
  /** The same as three rings on the floor. Long answers are written beside the names of the rings. */
  function ask(kind, words, rugs, asks, say) {
    const q = make(kind, words), i = q.options.indexOf(q.key), list = mix([q.key, ...mix(q.options.filter((_, k) => k !== i)).slice(0, 2)]).map(o => ({text: o, ok: o === q.key, why: q.no(o)})); if (/^\d+$/.test(q.key)) list.sort((a, b) => a.text - b.text);
    const long = list.some(o => o.text.length > 13), figure = (q.figure || '') + (long ? `<ul class="said">${list.map((o, k) => `<li><b style="background:${rugs[k][1]}${rugs[k][1] === '#f4b93a' ? ';color:#1a1440;text-shadow:none' : ''}">${big(rugs[k][0])}</b><span>${o.text}</span></li>`).join('')}</ul>` : '');
    return {q, time: TIME[kind], title: asks, how: q.text, say, yes: q.yes, late: `O tempo acabou. ${q.yes}`, figure, list: list.map((o, k) => ({...o, answer: o.text, text: long ? rugs[k][0] : o.text}))};
  }
  return {make, ask, KINDS: Object.keys(KINDS)};
})();
