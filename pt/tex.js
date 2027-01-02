'use strict';
/**
 * Sets the formulas of the exercises properly. The exercises are plain text that Lean checks and Unreal shares
 * ("(x² + 1)/(2x)", "[2 -1; -1 2]", "9/2*e^(-9/4)"), so the formulas are found and read here, turned into TeX and
 * drawn by KaTeX. Whatever is not understood, or everything if KaTeX did not load, stays the plain text it was.
 */
const Tex = (() => {
  const SUP = {'ᴸ': 'L', 'ᴿ': 'R', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '−', '⁼': '=', '⁽': '(', '⁾': ')', 'ⁿ': 'n', 'ⁱ': 'i', 'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd', 'ᵉ': 'e', 'ᶠ': 'f', 'ᵍ': 'g', 'ʰ': 'h', 'ʲ': 'j', 'ᵏ': 'k', 'ˡ': 'l', 'ᵐ': 'm', 'ᵒ': 'o', 'ᵖ': 'p', 'ʳ': 'r', 'ˢ': 's', 'ᵗ': 't', 'ᵘ': 'u', 'ᵛ': 'v', 'ʷ': 'w', 'ˣ': 'x', 'ʸ': 'y', 'ᶻ': 'z', 'ᵀ': 'ᵀ', 'ᴺ': 'N', '°': '°'};
  const SUB = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₊': '+', '₋': '−', '₌': '=', '₍': '(', '₎': ')', 'ₐ': 'a', 'ₑ': 'e', 'ₕ': 'h', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₒ': 'o', 'ₚ': 'p', 'ᵣ': 'r', 'ₛ': 's', 'ₜ': 't', 'ᵤ': 'u', 'ᵥ': 'v', 'ₓ': 'x'};
  const GREEK = {α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'varepsilon', ζ: 'zeta', η: 'eta', θ: 'theta', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'varphi', χ: 'chi', ψ: 'psi', ω: 'omega', Γ: 'Gamma', Δ: 'Delta', Θ: 'Theta', Λ: 'Lambda', Ξ: 'Xi', Σ: 'Sigma', Φ: 'Phi', Ψ: 'Psi', Ω: 'Omega', '∞': 'infty', '∂': 'partial', '∇': 'nabla', 'ℓ': 'ell', '⋯': 'cdots', '…': 'ldots', '∅': 'varnothing'};
  const BOARD = {'ℤ': 'Z', 'ℝ': 'R', 'ℚ': 'Q', 'ℂ': 'C', 'ℕ': 'N', '𝔽': 'F', '𝔸': 'A'};
  const OPS = {'+': '+', '-': '-', '−': '-', '·': '\\cdot ', '×': '\\times ', '⊗': '\\otimes ', '⊕': '\\oplus ', '∧': '\\wedge ', '∨': '\\vee ', '∘': '\\circ ', '∗': '\\ast ', '±': '\\pm ', '∪': '\\cup ', '∩': '\\cap ', '#': '\\mathbin{\\#}'};
  const RELS = {'=': '=', '<': '<', '>': '>', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '≡': '\\equiv ', '≅': '\\cong ', '≈': '\\approx ', '→': '\\to ', '↦': '\\mapsto ', '∈': '\\in ', '⊂': '\\subset ', '⊆': '\\subseteq ', '∝': '\\propto '};
  const CLOSE = {'(': ')', '[': ']', '{': '}', '⟨': '⟩', '⌊': '⌋', '⌈': '⌉'};
  const BRACE = {'(': '(', ')': ')', '[': '[', ']': ']', '{': '\\{', '}': '\\}', '⟨': '\\langle ', '⟩': '\\rangle ', '⌊': '\\lfloor ', '⌋': '\\rfloor ', '⌈': '\\lceil ', '⌉': '\\rceil '};
  // names that belong to a formula when something to act on follows
  const NAMES = new Set('sin cos tan sinh cosh exp log det dim lim max min inf sup gcd lcm Var Cov Corr E P tr div diag diam sgn deg Hom Ext Tor Ric scal ker im Res sen senh mdc mmc'.split(' '));
  // words that stand for a quantity when they are next to a sign: "MSE = variance + bias²"
  const NOUNS = new Set('observed expected projection variance bias content hook distance const stabiliser speed MSE Area observado esperado projeção variância viés conteúdo gancho distância estabilizador velocidade Área'.split(' '));
  // products of letters; every other word is language
  const LETTERS = new Set('qb mt ei fh di fg dh eg ae ai cg qg pL bn dn cn sx px qx pt bj Bn au bu cu aY aS bB wt xy xyz xx yy yx yz xz ab abc ac bd ad bc aX bX bY cX cY bJ kH kV kE ny nx nt tS tX tY ta uv uu vv uw fg gf XY YX PQR EG Af Ag Ax Av Bx Mv Mx Xv Xw Xf Yf Tf Tg Tx Lf Jf ct ck cp cv cx cy bx bt bxy ax ay az ikx ij il jl jk ik ix iy inx gv gw gxg kx kt xI xJ yJ xv xw wT xt yt st rs pq qr hk mn nk np kn kp tx ty rt ds aB Te fu px bk vr cz AB BA CX DX AX Rx Au tP gH Hg hg Ev Hv Ew Hw Ty gx fv Xb aH bK um vn ma nb rx mM nP ky tv hx hH hy gZ fX NM bp Cy pb SA bi ji AC AD AI AL AM AN AP AQ AT BC BD BE BI BP BQ BT CA CD CE CF CI CN EF MD PA PB PC PD PE PF QB RP YZ ca cd kd na zx PQ PR QR'.split(' '));
  const AFTER_A = /^(is|are|and|or|to|on|in|of|for|with|has|have|if|by|when|modulo|from|defines|defined|as|at|was|sends|over|times|divides|per|gives|acts|turns|minus|plus|into|the|inside)$/; // "a is …" speaks of the letter, "a bat …" does not

  /* ---- words and signs ---- */
  const RE = /(?<sp>\s+)|(?<num>\d+(?:\.\d+)?)|(?<sup>[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻᵀᴺᴸᴿ°]+)|(?<sub>[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ]+(?:\.[₀-₉]+)?)|(?<s>'s\b)|(?<pr>[′″‴]|'+(?!(?:s|th|re|ll)\b))|(?<w>[A-Za-zÀ-ÖØ-öø-ſ][\u0302\u0304]?(?:[A-Za-zÀ-ÖØ-öø-ſ]+(?:'(?:s|t|re|ll)\b)?)?)|(?<id>[\u0370-\u03ffℓ∞∂∇ℤℝℚℂℕ⋯…∅Ȳȳ][\u0302\u0304]?|𝔽|𝔸|𝒢|ℋ)|(?<ch>[^])/gu;
  const scan = (s, tight) => {
    const out = []; let gap = false, m; RE.lastIndex = 0;
    while (RE.lastIndex < s.length && (m = RE.exec(s))) {
      const g = m.groups; if (g.sp) { gap = true; continue; }
      const k = g.num ? 'num' : g.sup ? 'sup' : g.sub ? 'sub' : g.pr ? 'pr' : g.w || g.s ? 'w' : g.id ? 'id' : 'ch', at = m.index;
      if (k === 'w' && tight && !NAMES.has(m[0]) || k === 'w' && (LETTERS.has(m[0]) || m[0] === 'by' && /[+−-]\s*$/.test(s.slice(0, at)) || m[0] === 'me' && /^ =/.test(s.slice(at + 2)) || /^d[A-Zfgpqrs-z]$/.test(m[0]))) { const d = !tight && /^d./.test(m[0]); [...m[0]].forEach((c, i) => out.push({k: 'id', v: c, a: at + i, b: at + i + 1, gap: !i && gap, d: d && !i})); }
      else out.push({k: k === 'w' && /^[A-Za-zÀ-ÖØ-öø-ſ][\u0302\u0304]?$/.test(m[0]) ? 'id' : k, v: m[0], a: at, b: at + m[0].length, gap});
      gap = false;
    }
    for (let i = 0; i + 1 < out.length; i++) if (out[i].v === 'd' && out[i].k === 'id' && !out[i + 1].gap && /^[\u03b1-\u03c9]$/.test(out[i + 1].v)) out[i].d = true;
    return out;
  };

  const letter = v => {
    const n = v.normalize('NFD'), mark = n[1] === '\u0302' ? '\\hat ' : n[1] === '\u0304' ? '\\bar ' : n.length > 1 && n.charCodeAt(1) > 0x2ff && n.charCodeAt(1) < 0x370 ? null : '', c = [...n][0];
    if (mark === null) return null;
    const t = GREEK[c] ? `\\${GREEK[c]} ` : BOARD[c] ? `\\mathbb{${BOARD[c]}}` : v === '𝒢' ? '\\mathcal{G}' : v === 'ℋ' ? '\\mathcal{H}' : c;
    return mark ? `${mark}{${t}}` : t;
  };
  const wrap = p => p.tall ? [`\\mathopen{}\\left${p.o}`, `\\right${p.c}\\mathclose{}`] : [p.o, p.c];

  /** Reads from token i on. answer: "*" is a product. Every reader returns null, or {t: the TeX, i: the next token, …}. */
  const reader = (T, answer, tight) => {
    const is = (i, v) => T[i]?.k === 'ch' && T[i].v === v, near = i => T[i] && !T[i].gap;
    const word = i => T[i]?.k === 'w';
    const article = i => { // the letter a or A, or the word?
      const x = T[i], y = T[i + 1]; if (tight || answer || !/^[aA]$/.test(x.v) || x.k !== 'id') return false;
      if (!y || !y.gap || y.k === 'id' && /^[([]$/.test(T[i - 1]?.v) || y.v === '(' && T[i + 2]?.v === 'mod') return false; if (x.v === 'A' && /^(given|makes)$/.test(y.v) || y.v === 'boxes') return false; if (y.k === 'w') return !AFTER_A.test(y.v) && !NOUNS.has(y.v); if (y.k === 'ch') return !(OPS[y.v] || RELS[y.v] || y.v === '|' || y.v === '/'); return y.v !== '∂' && !y.d;
    };

    /** indices, exponents and primes behind something */
    let inside = 0; // in a sum or an integral
    const marks = (i, base, set) => {
      const end = base.endsWith('\\mathclose{}') ? '\\mathclose{}' : ''; let sub = '', sup = '', t = end ? base.slice(0, -end.length) : base, any = false; // the marks belong to the bracket
      const flush = () => { if (sub || sup) t = `${t}${sub && `_{${sub}}`}${sup && (/^'+$/.test(sup) ? sup : `^{${sup}}`)}`; sub = sup = ''; };
      for (;; any = true) {
        const x = T[i]; if (!x || x.gap) break; let s = null, down = false;
        if (x.k === 'sup') { s = [...x.v].map(c => SUP[c]).join(''); s = s === 'ᵀ' ? base.startsWith('\\int') ? 'T' : '\\mathsf{T}' : s === '°' ? '\\circ' : s === 'x' && set ? '\\times' : inner(s); i++; }
        else if (x.k === 'sub') { s = [...x.v].map(c => SUB[c] || c).join('').split('.').map(inner).join('\\cdot '); down = true; i++; }
        else if (x.k === 'pr') { s = "'".repeat(x.v[0] === "'" ? x.v.length : '′″‴'.indexOf(x.v) + 1); i++; if (sup) { t = `{${t}${sub && `_{${sub}}`}^{${sup}}}`; sub = ''; } sup = s; const y = T[i]; if (near(i) && y.k === 'sup') { const e = inner([...y.v].map(c => SUP[c]).join('')); t = `${t}${sub && `_{${sub}}`}${s}^{${e}}`; sub = sup = ''; i++; any = true; } continue; }
        else if (is(i, '!')) { flush(); t += '!'; i++; continue; }
        else if (is(i, '⊗') && near(i + 1) && T[i + 1].k === 'sup') { s = `\\otimes ${inner([...T[i + 1].v].map(c => SUP[c]).join(''))}`; i += 2; }
        else if (is(i, '*') && !answer) { s = '*'; i++; }
        else if ((is(i, '^') || is(i, '_')) && near(i + 1)) {
          down = x.v === '_'; const y = T[i + 1];
          if (is(i + 1, '∨')) { s = '\\vee'; i += 2; }
          else if (is(i + 1, '(') || is(i + 1, '{')) { const g = group(i + 1, true); if (!g) break; s = g.in; i = g.i; }
          else if (is(i + 1, '-') || is(i + 1, '−')) { if (T[i + 2]?.k !== 'num') break; s = '-' + T[i + 2].v; i += 3; }
          else if (y.k === 'num') { s = y.v; i += 2; }
          else if (y.k === 'id' || y.k === 'w') { const c = y.k === 'w' ? inner(y.v) : letter(y.v); if (!c) break; s = c; i += 2; if (!down && /^[φfg]$/.test(y.v) && is(i, '(') && near(i)) { const g = group(i, true); if (g) { s += g.t; i = g.i; } } while (y.k === 'id' && near(i) && T[i].k === 'id' && /^[a-z]$/.test(T[i].v) && /^[a-z]$/.test(y.v) && T[i].a === T[i - 1].b && down) s += T[i++].v; if (down && /^[XYZ]$/.test(y.v) && near(i) && /^[XYZ]$/.test(T[i].v)) s += T[i++].v; if (near(i) && T[i].k === 'sub' && !down) { s += `_{${inner([...T[i].v].map(c => SUB[c]).join(''))}}`; i++; } }
          else break;
        } else break;
        if (s === null) return null;
        if (down) { if (sub) { flush(); t = `{${t}}`; } sub = s; } else { if (sup) { flush(); t = `{${t}}`; } sup = s; }
      }
      flush(); return {t: t + end, i, any};
    };
    const inner = s => { const R = scan(s, true), p = reader(R, answer, true).list(0, R.length); return p ? p.t : `\\text{${s}}`; };

    /** ( … ), [ … ], { … } and their like, only if everything inside is a formula */
    const group = (i, exponent) => {
      const o = T[i].v; let j = i, deep = 0;
      for (; j < T.length; j++) { if (T[j].k !== 'ch') continue; if (CLOSE[T[j].v]) deep++; else if (')]}⟩⌋⌉'.includes(T[j].v) && !--deep) break; }
      if (j >= T.length || CLOSE[o] !== T[j].v && !('([)]'.includes(o) && '([)]'.includes(T[j].v))) return null;
      if (o === '[' && is(i + 1, '[') && near(i + 1) && is(j - 1, ']') && near(j)) { const g = reader(T, answer, tight).list(i + 2, j - 1); if (g && !/[[\]]/.test(g.t)) return {t: `\\llbracket ${g.t}\\rrbracket `, in: g.t, i: j + 1, list: true}; }
      const rows = [[]]; let semi = false, comma = false; { let d = 0; for (let k = i + 1; k < j; k++) { const v = T[k].k === 'ch' ? T[k].v : ''; if (CLOSE[v]) d++; if (')]}⟩⌋⌉'.includes(v) && v) d--; if (!d && v === ';') semi = true; if (!d && v === ',') comma = true; } }
      if (o === '[' && !comma) { // a matrix, or one line of numbers
        let k = i + 1, row = rows[0], fine = true; while (k < j && fine) { if (is(k, ';')) { rows.push(row = []); k++; continue; } const e = entry(k); if (!e || e.i > j) fine = false; else { row.push(e.t); k = e.i; } }
        if (fine && semi && rows.every(r => r.length === rows[0].length)) return {t: `\\begin{pmatrix}${rows.map(r => r.join('&')).join(rows.some(r => /frac/.test(r)) ? '\\\\[.4em]' : '\\\\')}\\end{pmatrix}\\mathclose{}`, in: '', i: j + 1, list: true, tall: true, matrix: rows.length};
        if (fine && !semi && row.length > 1) return {t: `[\\,${row.join('\\;\\;')}\\,]`, in: '', i: j + 1, list: true};
      }
      const p = list(i + 1, j, exponent); if (!p) return null;
      const [a, b] = wrap({o: BRACE[o], c: BRACE[T[j].v], tall: p.tall});
      return {t: `${a}${p.t}${b}`, in: p.t, i: j + 1, list: p.list, tall: p.tall, round: o === '(' && T[j].v === ')', solo: p.solo && o === '(' && T[j].v === ')', wide: p.wide, set: p.set};
    };
    const entry = i => { let s = ''; if (is(i, '-') || is(i, '−')) { s = '-'; i++; if (!near(i)) return null; } const p = term(i, false, true); return p && {...p, t: s + p.t}; };

    /** formulas in a row up to token j: "0, 1, …", "1 2 3", "X | Y = 2" */
    const list = (i, j, exponent) => {
      let t = '', many = false, tall = false, solo = false, wide = false, set = false, n = 0; if (i >= j) return null;
      while (i < j) {
        const x = T[i];
        if (is(i, ',') || is(i, ';')) { t += x.v + '\\,'; many = true; i++; n = 0; continue; }
        if (is(i, ':') || is(i, '|') && n) { t += x.v === ':' ? '\\mathbin{:}' : '\\mid '; many = true; i++; n = 0; continue; }
        if (n) { if (!x.gap) return null; t += '\\;'; many = true; } // (1 2 3)
        const p = formula(i, exponent); if (!p || p.i > j) return null;
        t += p.t; tall ||= p.tall; wide ||= p.wide; set ||= p.set; solo = p.solo; i = p.i; n = 1;
      }
      return {t, i, list: many, tall, solo: solo && !many, wide, set};
    };

    /** one thing with its marks: x, 12, (…), |…|, √…, sin …, ∫ */
    const factor = (i, exponent) => {
      const x = T[i]; if (!x) return null; let p;
      if (x.k === 'num') return {...marks(i + 1, x.v), num: true, lone: T[i + 1]?.k !== 'sup'};
      if (x.k === 'ch') {
        if (x.v === '½') return {t: '\\tfrac12 ', i: i + 1, num: true};
        if (CLOSE[x.v]) { const g = group(i, exponent); if (!g) return null; if (x.v === '(' && !g.set && near(g.i) && T[g.i].v === '¹') return {...g, i: g.i + 1, group: true}; const m = marks(g.i, g.t, g.set); return m && {...g, t: m.t, i: m.i, any: m.any, group: true}; }
        if (x.v === '|' || x.v === '‖') { let k = i + 1; if (!near(k)) return null; const f = formula(k, exponent, x.v); if (!f || !is(f.i, x.v)) return null; const b = x.v === '|' ? '|' : '\\|', [l, r] = f.tall ? [`\\mathopen{}\\left${b}`, `\\right${b}\\mathclose{}`] : [x.v === '|' ? '\\lvert ' : '\\lVert ', x.v === '|' ? '\\rvert ' : '\\rVert ']; const m = marks(f.i + 1, l + f.t + r); return m && {...m, tall: f.tall}; }
        if (x.v === '√' || x.v === '∛') { const n = is(i + 1, '−') ? 1 : 0, g = near(i + 1 + n) && near(i + 1) && (is(i + 1, '(') ? group(i + 1, true) : factor(i + 1 + n, true)); if (!g) return null; return {t: `\\sqrt{${n ? '-' : ''}${is(i + 1, '(') ? g.in : g.t}}`, i: g.i, wide: false}; }
        if ('∫∬∮∏∑'.includes(x.v)) return big(i, {'∫': '\\int', '∬': '\\iint', '∮': '\\oint', '∏': '\\prod', '∑': '\\sum'}[x.v]);
        return null;
      }
      if (x.k === 'id') {
        if (article(i)) return null;
        if (x.v === 'Σ' && sums(i)) return big(i, '\\sum');
        if (x.v === '∂' && is(i + 1, '/') && T[i + 2]?.v === '∂' && T[i + 3]?.k === 'id') return {t: `\\frac{\\partial}{\\partial ${letter(T[i + 3].v)}}`, i: i + 4, tall: true, op: true};
        if (answer && x.v === 'e') return marks(i + 1, 'e');
        if (x.v === 'C' && !tight && is(i + 1, '(') && near(i + 1)) { const g = group(i + 1), two = g && g.t.slice(1, -1).split(',\\,'); if (g?.list && two.length === 2 && !/[([]/.test(two.join(''))) { const m = marks(g.i, `\\binom{${two[0]}}{${two[1]}}`); return {...m, tall: true}; } }
        const c = letter(x.v); if (!c) return null; if (x.v === 'x' && near(i + 1) && T[i + 1].v === '¹') return {t: c, i: i + 2, id: true}; const m = marks(i + 1, c, BOARD[x.v]); return m && {...m, set: !!BOARD[x.v], id: true, d: x.d};
      }
      if (x.k === 'w') {
        if (answer && x.v === 'pi') return {...marks(i + 1, '\\pi '), id: true};
        if (answer && x.v === 'sqrt' && is(i + 1, '(')) { const g = group(i + 1, true); return g && {t: `\\sqrt{${g.in}}`, i: g.i}; }
        const m = marks(i + 1, `\\operatorname{${x.v}}`); if (!m) return null;
        if (NAMES.has(x.v) && is(m.i, '/') && near(m.i)) return m;
        if (/^(lim|max|min|sup|inf)$/.test(x.v) && T[m.i]?.gap && T[m.i].k !== 'w') return big(i, `\\${x.v}`);
        if (NAMES.has(x.v)) { const y = T[m.i]; if (y && (near(m.i) ? is(m.i, '(') || is(m.i, '[') : true) && !(y.k === 'w' && !NAMES.has(y.v)) && (is(m.i, '−') || is(m.i, '-') ? near(m.i + 1) : true)) { let s = ''; let k = m.i; if ((is(k, '−') || is(k, '-')) && T[k].gap) return null; const g = factor(k, exponent); if (g) { p = g; while (near(p.i) && !exponent && (T[p.i].k === 'id')) { const q = factor(p.i, exponent); if (!q) break; p = {...q, t: p.t + q.t}; } return {...p, t: m.t + s + (is(k, '(') || is(k, '[') ? '' : ' ') + p.t, fn: true, list: false, group: false, solo: false, num: false, id: false, set: false}; } } }
        else if (/^\p{L}/u.test(x.v) && is(m.i, '(') && near(m.i) && (!m.any || /^(sl|gl|so|sp|SL|GL|PGL)$/.test(x.v))) { const g = group(m.i); if (g) { const q = marks(g.i, `${m.t.replace('operatorname', 'text')}${g.t}`); return {...q, fn: true}; } }
        else if (near(i + 1) && is(i + 1, '[') && x.v === 'χ') return null;
        if (NOUNS.has(x.v)) { const a = T[i - 1], b = T[i + 1], sign = y => y?.k === 'ch' && (OPS[y.v] && y.v !== '-' || RELS[y.v] || y.v === '/' || '|‖'.includes(y.v) && !(y === b && b.gap)); if (m.any || sign(a) || sign(b)) return marks(i + 1, `\\text{${x.v}}`); }
        return null;
      }
      return null;
    };
    const sums = i => { // Σ is a sum, or the name of a matrix or a surface
      const before = T[i - 1], y = T[i + 1]; if (!y || before && !T[i].gap && (before.k === 'id' || before.k === 'sup' && !(is(i + 1, '(') && before.v !== 'ᵀ'))) return false;
      let k = i + 1; while (near(k) && (T[k].k === 'sub' || T[k].k === 'sup')) k++; if (k > i + 1) return false;
      if (is(k, '_')) { k++; if (is(k, '{')) { while (T[k] && !is(k, '}')) k++; } k++; if (!T[k]?.gap) return false; }
      const z = T[k]; if (!z || z.k === 'w' && !NAMES.has(z.v)) return false;
      if (z.k === 'ch') return !!CLOSE[z.v] || '|‖√'.includes(z.v) || NOUNS.has(z.v) || '-−'.includes(z.v) && z.gap && near(k + 1); return true;
    };
    const big = (i, name) => {
      const m = marks(i + 1, name); if (!m) return null; let k = m.i, s = ''; if (is(k, '-') || is(k, '−')) { s = '-'; k++; } inside++; let p = term(k, false); inside--; if (!p) return null;
      if (is(p.i, '/') && !inside && T[p.i + 1]?.v === T[i].v) { const q = factor(p.i + 1); if (q) return {...q, t: `\\dfrac{\\displaystyle ${m.t} ${s}${p.t}}{\\displaystyle ${q.t}}`, tall: true, big: false, wide: true, bar: true}; } // ∫ … / ∫ …
      return {...p, t: `${m.t} ${s}${p.t}`, tall: true, big: true, group: false, solo: false, num: false, id: false, list: false, lone: false};
    };

    /** factors side by side, and fractions */
    const term = (i, exponent, cell) => {
      const parts = []; let p, tall = false, wide = false, bigs = false, set = false;
      const put = q => { parts.push(q); tall ||= q.tall; wide ||= q.wide; bigs ||= q.big; set ||= q.set; };
      if (!(p = factor(i, exponent))) return null;
      put({...p, a: i}); i = p.i;
      for (;;) {
        const x = T[i]; if (!x) break;
        if (is(i, '/')) { // the numerator is everything that touches the bar
          const q = below(i + 1, exponent); if (!q) break;
          let k = parts.length - 1; while (k > 0 && !parts[k].gap && !parts[k].bar && !parts[k].op && !parts[k].big) k--;
          if (parts[k].bar || parts[k].op) k = Math.min(k + 1, parts.length - 1);
          const up = parts.splice(k), one = up.length === 1 && up[0], top = up.map(u => u.t).join(''), strip = u => u && u.group && u.round && !u.any && !u.list && u.in ? u.in : null;
          const over = strip(one) ?? top, under = strip(q.one) ?? q.t, plain = up.every(u => u.num || u.id && !u.set) && up.length < 3 && q.plain, quotient = up.some(u => u.set) || q.set || /^(?:[kF]\[.*\]|G)$/.test(top) || top === '\\lambda ' && q.t === '\\mu ' || /^[RSLKM]$/.test(top) && /^(?:[A-Z]|\([a-zA-Z](?:\\cdot [A-Z])?\)|f\^\{-1\}\([A-Z]\))$/.test(q.t) || /^\\text\{SU\}\(\d\)$/.test(top);
          if (one && one.big) return null;
          const flat = exponent || quotient, t = flat ? `${top}/${q.t}` : plain ? `\\frac{${over}}{${under}}` : `\\dfrac{${over}}{${under.replace(/\\dfrac/g, '\\frac')}}`;
          i = q.i; put({t, bar: true, gap: up[0].gap, tall: !flat, wide: !flat && !plain, set: quotient, num: !flat && plain && up.every(u => u.num)}); continue;
        }
        if (answer && is(i, '*')) { p = factor(i + 1, exponent); if (!p) break; put({...p, t: (/^\d/.test(p.t) ? '\\cdot ' : '\\,') + p.t}); i = p.i; continue; }
        if (x.gap) { // "∫ u² dx", "s₂ s₄", "dim V", but never "3 4" or "x (see …)"
          if (cell || x.k === 'num' || x.k === 'ch' && !(bigs && (CLOSE[x.v] || '|‖√∫∏'.includes(x.v)) || '∫∮∏'.includes(x.v)) || x.k === 'sup' || x.k === 'sub') break;
          if (x.k === 'w' && !NAMES.has(x.v) || x.k === 'id' && T[i + 1]?.v === 'times') break; // "applying σ m times"
        } else if (x.k === 'num' && !tight) break;
        p = factor(i, exponent); if (!p) break;
        const last = parts[parts.length - 1];
        if (last.num && last.t === '1' && p.fn && !x.gap) parts.pop(); // "1cos t"
        if (parts.length === 1 && last.solo && last.group && !last.any && (!x.gap || p.big)) { last.t = last.in; last.group = false; } // (5/2)u
        put({...p, t: ((p.d || x.gap && !p.op) && !last.big ? '\\,' : '') + p.t, gap: x.gap}); i = p.i;
      }
      const lone = parts.length === 1 ? parts[0] : {}; if (lone.solo && lone.group && !lone.any && is(i, '·')) { lone.t = lone.in; lone.group = false; } // (1/n)·Σ …
      return {t: parts.map(q => q.t).join(''), i, tall, wide, big: bigs, set, solo: !!lone.bar && tall, num: !!lone.num, lone: !!lone.lone, group: lone.group, list: lone.list, matrix: Math.max(0, ...parts.map(q => q.matrix || 0)), any: lone.any, in: lone.in};
    };
    /** what stands under the bar: "2πi", "(x + 1)", "f(m)", "√k" */
    const below = (i, exponent) => {
      const p = factor(i, exponent); if (!p || p.op || p.big && (inside || !/^\\(sum|prod)/.test(p.t))) return null; let t = p.t, k = p.i, n = 1, all = p.num || p.id && !p.set, num = p.num;
      if (p.t === '\\partial ' && near(k)) { let q = factor(k, exponent); if (q && near(q.i) && T[q.i].v === '∂') { const r = below(q.i, exponent); q = r && {...r, t: `${q.t}${r.t}`}; } return q && {t: t + q.t, i: q.i, one: false, plain: true, num: false}; } // ∂f/∂t
      while (near(k) && T[k].k !== 'ch' && T[k].k !== 'w' && (p.num || p.d) || p.id && near(k) && (is(k, '(') || is(k, '[')) && n === 1) { const q = factor(k, exponent); if (!q) break; t += q.t; k = q.i; n++; num = false; all &&= !!q.id; }
      return {t, i: k, one: n === 1 && p, plain: all && n < 3, num, set: p.set};
    };

    /** terms with signs and relations between them */
    const formula = (i, exponent, bar) => {
      let t = '', tall = false, wide = false, bigs = false, set = false, matrix = 0, n = 0, signs = 0, last = null;
      for (;;) {
        let s = '', k = i, x = T[k];
        if (n) {
          if (!x) break;
          if (bar && x.k === 'ch' && x.v === bar) break;
          if (x.k === 'w' && x.v === 'mod' && x.gap) { s = '\\bmod '; k++; }
          else if (is(k, '(') && x.gap && T[k + 1]?.v === 'mod') { const g = formula(k + 2); if (!g || !is(g.i, ')')) break; t += `\\pmod{${g.t}}`; i = g.i + 1; continue; }
          else if (x.k === 'ch' && OPS[x.v]) { if (x.v === '-' && !x.gap && !answer && !tight) break; if (x.v === '-' && !!x.gap !== !!T[k + 1]?.gap && x.gap) break; s = OPS[x.v]; k++; }
          else if (x.k === 'ch' && RELS[x.v]) { s = RELS[x.v]; k++; }
          else if (x.k === 'ch' && x.v === ':' && x.gap && T[k + 1]?.gap && (tight || last.num)) { s = ':'; k++; }
          else if (x.k === 'ch' && x.v === '|' && !!x.gap === !!T[k + 1]?.gap && (x.gap || tight || exponent)) { s = '\\mid '; k++; }
          else break;
        }
        let m = ''; if (T[k]?.k === 'ch' && '-−+±'.includes(T[k].v) && T[k + 1] && (near(k + 1) || !n)) { m = OPS[T[k].v]; k++; } else if (!n && T[k]?.k === 'ch' && RELS[T[k].v] && !tight && T[k].v !== '<') { m = RELS[T[k].v]; k++; }
        const p = term(k, exponent); if (!p) break;
        t += s + (m && n && !/^[=<>\\]/.test(s) ? `(${m}${p.t})` : m + p.t); if (n || m) signs++; tall ||= p.tall; wide ||= p.wide; bigs ||= p.big; set ||= p.set; matrix = Math.max(matrix, p.matrix); last = p; n++; i = p.i;
      }
      if (!n) return null;
      return {...(n === 1 && !signs ? last : {}), t, i, tall, wide, big: bigs, set, matrix, solo: n === 1 && !signs && last.solo, signs, lone: n === 1 && last.lone, terms: n};
    };
    return {formula, list, article};
  };

  /** Cuts a text into language (strings) and formulas ({tex, block}). */
  const read = (text, {answer = false, block = false, plain = text} = {}) => {
    if (text.includes('⟦')) { // a translation: its formulas are marked, because the words around them are not English
      let paren = 0;
      return text.split(/⟦([^⟧]*)⟧/).map((source, i) => {
        if (i % 2 === 0) { paren += source.split('(').length - source.split(')').length; return source; }
        const T = scan(source), R = reader(T, false), one = R.formula(0), p = one && one.i === T.length ? one : R.list(0, T.length); if (!p || p.i !== T.length) return source;
        return {tex: p.t, block: block && !paren && (p.matrix > 1 || (p.wide || p.big) && source.length > 13), source};
      }).filter(s => s !== '');
    }
    const T = scan(text), R = reader(T, answer), out = []; let from = 0, paren = 0;
    if (answer) { const p = R.formula(0) || null; if (p && p.i === T.length) return [{tex: p.t}]; const q = R.list(0, T.length); return q && q.i === T.length ? [{tex: q.t}] : [plain]; }
    for (let i = 0; i < T.length;) {
      const x = T[i]; if (x.k === 'ch' && x.v === '(') paren++; if (x.k === 'ch' && x.v === ')') paren--;
      const joined = i && !x.gap && (T[i - 1].k === 'w' || x.v === '-' && T[i - 1].v !== '('); let p = joined || x.k === 'ch' && x.v === '…' || x.v === '…' ? null : R.formula(i);
      if (p && x.k === 'ch' && x.v === '(') paren--;
      if (p && p.lone && (p.i === i + 1 || p.i === i + 2)) { // a number by itself is part of the sentence
        const neg = p.i === i + 2; if (neg && '-−'.includes(x.v)) { out.push(text.slice(from, x.a) + '−'); from = T[i + 1].a; } if (!neg || '-−'.includes(x.v)) { i = p.i; continue; }
      }
      if (!p) { i++; continue; }
      const a = x.a, b = T[p.i - 1].b, source = text.slice(a, b);
      out.push(text.slice(from, a)); from = b; i = p.i;
      const heavy = block && !paren && (p.matrix > 1 || (p.wide || p.big) && source.length > 13);
      out.push({tex: p.t, block: heavy, source});
      if (p.matrix > 1) { const m = /^\s*\(rows separated by semicolons\)/.exec(text.slice(b)); if (m) { from = b + m[0].length; while (i < T.length && T[i].a < from) i++; } }
    }
    out.push(text.slice(from)); return out.filter(s => s !== '');
  };

  /** Puts a text into an element, the formulas drawn. The plain words stay for screen readers. */
  const fill = (el, text, options = {}) => {
    el.replaceChildren(); el.classList.remove('sums'); const K = document.getElementById('formulas')?.sheet && globalThis.katex, {plain = text.replace(/[⟦⟧]/g, '')} = options; let parts; try { parts = K ? read(text, options) : [plain]; } catch { parts = [plain]; }
    const draw = tex => { const s = document.createElement('span'); K.render(tex, s, {displayMode: false, throwOnError: true, strict: false, output: 'htmlAndMathml'}); return s; };
    try {
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]; if (typeof p === 'string') { el.append(p); continue; }
        let tail = ''; if (typeof parts[i + 1] === 'string') { tail = /^\S*/.exec(parts[i + 1])[0]; parts[i + 1] = parts[i + 1].slice(tail.length); }
        const point = /^[,.;:?)\]”]+$/.test(tail) ? `\\text{${tail}}` : '';
        const s = draw((p.block || options.answer ? '\\displaystyle ' : '') + p.tex + point); s.className = p.block ? 'sum' : !options.answer && p.source.length < 15 ? 'tied' : '';
        if (tail && !point) { const w = document.createElement('span'); w.className = 'tied'; w.append(s, tail); el.append(w); } else el.append(s);
      }
      if (parts.some(p => typeof p !== 'string')) el.classList.add('sums');
    } catch { el.textContent = plain; }
    fit(el);
  };
  /** A long formula gets smaller until it fits, and can be pushed aside if that is not enough. */
  const fit = el => { for (const s of el.querySelectorAll('.sum')) { s.style.fontSize = ''; const w = s.scrollWidth, c = s.clientWidth; if (c && w > c) s.style.fontSize = `${Math.max(.62, c / w * .98)}em`; }
    const room = el.clientWidth; if (room) for (const k of el.querySelectorAll('.katex')) { const s = k.parentElement; if (s.closest('.sum')) continue; s.style.fontSize = ''; const w = Math.max(0, ...[...k.querySelectorAll('.base')].map(b => b.offsetWidth)); if (w > room) s.style.fontSize = `${Math.max(.62, room / w * .98)}em`; } // a piece of a formula that no line can hold
  };
  return {read, fill, fit};
})();
if (typeof module !== 'undefined') module.exports = Tex;
