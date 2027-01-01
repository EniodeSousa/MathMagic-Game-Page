// Riddles of pure logic for the cavern of the Lord of Lies: three doors that ask, and a demon who never says anything true.
// Every riddle is made up on the spot and thrown away again unless exactly one answer fits.
const Logic = (() => {
  const pick = l => l[Math.floor(Math.random() * l.length)], mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), big = s => s[0].toUpperCase() + s.slice(1), count = l => l.filter(Boolean).length;
  const rows = l => `<ul class="said">${l.map(([who, text, tone]) => `<li><b${tone ? ` style="background:${tone}${tone === '#f4b93a' ? ';color:#1a1440;text-shadow:none' : ''}"` : ''}>${who}</b><span>${text}</span></li>`).join('')}</ul>`;

  // ---------------------------------------------------------------- the first door: three masks, and each of them always tells the truth or always lies
  const MASKS = ['Ash', 'Bone', 'Clay'], KINDS = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n & 1, n >> 1 & 1, n >> 2 & 1].map(Boolean));
  const group = t => { const l = MASKS.filter((_, i) => t[i]); return ['None of them', `Only ${l[0]}`, l.join(' and '), 'All three'][l.length]; };
  const spoken = i => { const [j, k] = mix([0, 1, 2].filter(n => n !== i)), J = MASKS[j], K = MASKS[k]; return [[`${J} lies.`, t => !t[j]], [`${J} tells the truth.`, t => t[j]], [`${J} and ${K} are of the same kind.`, t => t[j] === t[k]], [`${J} and ${K} are not of the same kind.`, t => t[j] !== t[k]], ['Exactly one of us tells the truth.', t => count(t) === 1], ['Exactly two of us tell the truth.', t => count(t) === 2], [`If ${J} tells the truth, so does ${K}.`, t => !t[j] || t[k]], [`${J} lies, or ${K} lies.`, t => !t[j] || !t[k]], ['All of us lie.', t => !count(t)]]; };
  function masks() {
    for (;;) {
      const said = [0, 1, 2].map(i => pick(spoken(i))), fits = t => said.every(([, f], i) => f(t) === t[i]), good = KINDS.filter(fits); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 3) continue;
      return {who: 'The first door', text: 'Three masks hang on the stone. Each of them always tells the truth, or always lies. Who tells the truth?', hint: 'Try it out: suppose that one of them tells the truth, and see what follows.', figure: rows(said.map(([s], i) => [MASKS[i], `“${s}”`])), options: KINDS.map(group), key: group(good[0]), said, words: true,
        no(n) { const t = KINDS.find(t => group(t) === n), i = said.findIndex(([, f], i) => f(t) !== t[i]); return `“${n}” cannot be. ${MASKS[i]} would be ${t[i] ? 'honest' : 'a liar'}, and yet its sentence would be ${t[i] ? 'false' : 'true'}.`; }, yes: `Right: ${group(good[0]).toLowerCase().replace(/ash|bone|clay/g, big)}. The masks fall silent, and the stone sinks into the ground.`};
    }
  }

  // ---------------------------------------------------------------- the second door: a key in one of four caskets, and only so many of the inscriptions are true
  const CASKETS = [['red', '#e2382a'], ['blue', '#2f6fe0'], ['green', '#1f8f55'], ['gold', '#c9930a']], NUMBER = ['none', 'one', 'two', 'three', 'four'];
  function caskets() {
    for (;;) {
      const plain = i => { const [j, k] = mix([0, 1, 2, 3].filter(n => n !== i)), J = CASKETS[j][0], K = CASKETS[k][0]; return pick([['The key is in here.', p => p === i], ['The key is not in here.', p => p !== i], [`The key is in the ${J} casket.`, p => p === j], [`The key is not in the ${J} casket.`, p => p !== j], [`The key is in the ${J} or in the ${K} casket.`, p => p === j || p === k], [`The key is neither in here nor in the ${J} casket.`, p => p !== i && p !== j]]); };
      const said = [0, 1, 2, 3].map(plain), i = pick([0, 1, 2, 3]), j = pick([0, 1, 2, 3].filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = Math.random() < .5 ? [`The ${CASKETS[j][0]} casket says the truth.`, f] : [`The ${CASKETS[j][0]} casket lies.`, p => !f(p)];
      const k = pick([1, 1, 2, 3]), true_ = p => count(said.map(([, f]) => f(p))), good = [0, 1, 2, 3].filter(p => true_(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 4) continue;
      return {who: 'The second door', text: `The key to this door lies in one of four caskets. ${k > 1 ? `Exactly ${NUMBER[k]} of the inscriptions are true` : 'Exactly one of the inscriptions is true'}. Where is the key?`, hint: 'Take the caskets one by one: if the key were in this one, how many inscriptions would be true?', figure: rows(said.map(([s], i) => [big(CASKETS[i][0]), s, CASKETS[i][1]])), options: CASKETS.map(c => big(c[0])), key: big(CASKETS[good[0]][0]), said, k, words: true,
        no(n) { const p = CASKETS.findIndex(c => big(c[0]) === n), t = true_(p); return `With the key in the ${n.toLowerCase()} casket, ${t ? `${NUMBER[t]} of the inscriptions would be` : 'none of the inscriptions would be'} true, not ${NUMBER[k]}.`; }, yes: `Right. There it lies, in the ${CASKETS[good[0]][0]} casket, and it fits.`};
    }
  }

  // ---------------------------------------------------------------- the third door: which cards must be turned to find out whether it lies?
  const DECKS = [() => [['a wolf', 'wolf'], ['a goat', 'goat'], ['an even number', String(2 * Math.ceil(Math.random() * 4))], ['an odd number', String(2 * Math.ceil(Math.random() * 4) + 1)]], () => [['a moon', 'moon'], ['a sun', 'sun'], ['a vowel', pick(['A', 'E', 'U'])], ['a consonant', pick(['K', 'R', 'T'])]], () => [['a crown', 'crown'], ['a chain', 'chain'], ['a number above 5', String(6 + Math.floor(Math.random() * 4))], ['a number up to 5', String(1 + Math.floor(Math.random() * 5))]], () => [['a flame', 'flame'], ['a drop of water', 'drop'], ['a triangle', '△'], ['a square', '□']]];
  function cards() {
    const deck = pick(DECKS)(), side = pick([0, 2]), a = pick([0, 1]), b = pick([0, 1]), P = deck[side + a], Q = deck[2 - side + b], N = deck[2 - side + 1 - b], shown = mix(deck), at = c => shown.indexOf(c), name = c => c[1];
    const claim = pick([`If there is ${P[0]} on one side, there is ${Q[0]} on the other.`, `Every card with ${P[0]} has ${Q[0]} on the other side.`, `No card with ${P[0]} has ${N[0]} on the other side.`, `There is ${P[0]} on a card only if there is ${Q[0]} on the other side.`]), pairs = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push([i, j]);
    const sets = [...pairs, [at(P)], [0, 1, 2, 3]], text = s => s.length === 4 ? 'All four' : s.length === 1 ? `Only ${name(shown[s[0]])}` : s.map(i => name(shown[i])).join(' and '), key = [at(P), at(N)].sort((x, y) => x - y);
    const figure = `<svg viewBox="0 0 372 122" role="img" aria-label="Four cards: ${shown.map(name).join(', ')}">${shown.map((c, i) => `<g transform="translate(${4 + i * 93} 4)"><rect width="84" height="114" rx="9" fill="#fffaf0" stroke="#1f41b4" stroke-width="3"/>${Icons.card(c[1]) ? `<g transform="translate(9 ${c[1].length > 1 ? 9 : 24}) scale(1.375)">${Icons.card(c[1])}</g>${c[1].length > 1 ? `<text x="42" y="102" text-anchor="middle" font-family="Georgia, serif" font-size="21" fill="#0f1c56">${c[1]}</text>` : ''}` : `<text x="42" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="56" fill="#0f1c56">${c[1]}</text>`}</g>`).join('')}</svg>`;
    return {who: 'The third door', text: `Every card has ${deck[0][0]} or ${deck[1][0]} on one side, and ${deck[2][0]} or ${deck[3][0]} on the other. The door claims: “${claim}” Which cards must you turn to find out whether it lies?`, hint: 'Ask of every card: could anything behind it make the sentence false?', figure, options: sets.map(text), key: text(key), shown, P, N, claim, words: true,
      no(n) { const s = sets.find(s => text(s) === n); return !s.includes(at(P)) ? `You left ${name(P)} alone. With ${N[0]} behind it, the sentence would be false.` : !s.includes(at(N)) ? `You left ${name(N)} alone. With ${P[0]} behind it, the sentence would be false.` : `Two were enough: ${text(key)}. Nothing behind the others could make the sentence false.`; }, yes: `Right: ${text(key)}. Only they could have caught it lying. It was lying, of course.`};
  }
  const door = i => [masks, caskets, cards][i]();

  // ---------------------------------------------------------------- Falsum: whatever he says is false. What does that make true?
  const THINGS = [['wolves', 'wolf', 'tame'], ['doors', 'door', 'open'], ['prisoners', 'prisoner', 'free'], ['torches', 'torch', 'lit'], ['promises', 'promise', 'kept'], ['witnesses', 'witness', 'alive']];
  /** The worlds are lists of up to four things, each with the property or without it. */
  const ALL = [1, 2, 3, 4].flatMap(n => Array.from({length: 2 ** n}, (_, m) => Array.from({length: n}, (_, i) => !!(m >> i & 1))));
  function general() {
    const [many, one, is] = pick(THINGS), all = [`All ${many} are ${is}`, w => w.every(Boolean)], none = [`No ${one} is ${is}`, w => !w.some(Boolean)], some = [`At least one ${one} is ${is}`, w => w.some(Boolean)], other = [`At least one ${one} is not ${is}`, w => !w.every(Boolean)], exact = [`Exactly one ${one} is ${is}`, w => count(w) === 1], both = [`Some ${many} are ${is}, and some are not`, w => w.some(Boolean) && !w.every(Boolean)];
    const [said, right, wrong, why] = pick([[`All my ${many} are ${is}.`, other, [none, some], `One ${one} that is not ${is} is enough to make a liar of him. About the others we know nothing.`], [`None of my ${many} is ${is}.`, some, [all, other], `One ${one} that is ${is} is enough to make a liar of him. About the others we know nothing.`], [`At least one of my ${many} is ${is}.`, none, [all, exact], `If even one were ${is}, he would have told the truth. So there is none.`], [`At least one of my ${many} is not ${is}.`, all, [none, both], `If even one were not ${is}, he would have told the truth. So all of them are.`]]);
    const claim = {[other[0]]: all, [some[0]]: none, [none[0]]: some, [all[0]]: other}[right[0]][1];
    return {said, claim, worlds: ALL, right, wrong, why};
  }
  const FACTS = [['the gate is open', 'the gate is shut'], ['the moon shines', 'the moon does not shine'], ['the fire burns', 'the fire is out'], ['the key is gold', 'the key is not gold'], ['the wolf sleeps', 'the wolf is awake'], ['the bridge holds', 'the bridge does not hold']];
  function joined() {
    const [[a, A], [b, B]] = mix(FACTS), and = (x, y, f) => [`${big(x)}, and ${y}`, f], pp = and(a, b, w => w[0] && w[1]), pn = and(a, B, w => w[0] && !w[1]), np = and(A, b, w => !w[0] && w[1]), nn = and(A, B, w => !w[0] && !w[1]);
    const [said, claim, right, wrong, why] = pick([
      [`${big(a)}, and ${b}.`, w => w[0] && w[1], [`${big(A)}, or ${B}, or both`, w => !w[0] || !w[1]], [nn, np], '“And” is false as soon as one of the two is false. It need not be both.'],
      [`${big(a)}, or ${b}.`, w => w[0] || w[1], nn, [pn, np], '“Or” is false only if both halves are false.'],
      [`If ${a}, then ${b}.`, w => !w[0] || w[1], pn, [nn, np], '“If ..., then ...” is false in one case only: the first half is true, and the second is not.'],
      [`${big(a)} only if ${b}.`, w => !w[0] || w[1], pn, [nn, np], '“Only if” is broken in one case only: the first half is true, and the second is not.'],
      [`${big(A)}, and ${B}.`, w => !w[0] && !w[1], [`${big(a)}, or ${b}, or both`, w => w[0] || w[1]], [pp, pn], 'He says that both are missing. That is false as soon as one of them is there.']]);
    return {said, claim, worlds: [0, 1, 2, 3].map(n => [!!(n & 1), !!(n >> 1)]), right, wrong, why};
  }
  const RINGS = ['red', 'yellow', 'blue'];
  /** Three inscriptions, and what he says about them is false, too. */
  function hearts() {
    const say = i => { const [j, k] = mix([0, 1, 2].filter(n => n !== i)); return pick([['It is here.', p => p === i], ['It is not here.', p => p !== i], [`It is under the ${RINGS[j]} ring.`, p => p === j], [`It is not under the ${RINGS[j]} ring.`, p => p !== j], [`It is here, or under the ${RINGS[k]} ring.`, p => p === i || p === k]]); };
    const ABOUT = [['At least two of the inscriptions are true.', n => n >= 2, 'at most one is true'], ['Not more than one of the inscriptions is true.', n => n <= 1, 'at least two are true'], ['None of the inscriptions is true.', n => n === 0, 'at least one is true'], ['All three inscriptions are true.', n => n === 3, 'at least one is false'], ['At least one of the inscriptions is false.', n => n < 3, 'all three are true']];
    for (;;) {
      const list = [0, 1, 2].map(say), [said, claim, so] = pick(ABOUT), n = p => count(list.map(([, f]) => f(p))), good = [0, 1, 2].filter(p => !claim(n(p))); if (good.length !== 1 || new Set(list.map(l => l[0])).size < 3) continue; const g = good[0], num = v => ['none', 'one', 'two', 'all three'][v];
      return {said, so, list: list.map(([text, f], i) => ({text, f, ok: i === g, why: `He lies, so ${so}. With the heart under the ${RINGS[i]} ring it would be ${num(n(i))}. It was under the ${RINGS[g]} one.`})), yes: `He lies, so ${so}. Only the ${RINGS[g]} ring fits.`, n, claim};
    }
  }
  function lies(stage, tones = []) {
    const paint = (q, list) => ({...q, list, figure: rows(list.map((o, i) => [big(RINGS[i]), o.text, tones[i]]))});
    if (stage === 2) { const q = hearts(); return paint({time: 55, title: `“My heart lies under one of these rings. ${q.said}”`, how: 'The first sentence is written on the wall, so it is true. The second one he says himself. Stand on the ring with the heart', say: 'He takes something out of his chest and hides it.', yes: q.yes, late: `Time. ${q.yes}`, q}, q.list); }
    const q = [general, joined][stage](), list = mix([q.right, ...q.wrong]).map(([text, holds]) => ({text, holds, ok: text === q.right[0], why: `That does not follow. ${q.why}`}));
    return paint({time: [34, 40][stage], title: `“${q.said}” What is certainly true?`, how: 'He always lies. Stand on the ring whose sentence must be true', say: ['“I have never told a lie in my life.”', '“You may trust me. Everybody does.”'][stage], yes: q.why, late: `Time. ${q.why}`, q}, list);
  }
  return {door, masks, caskets, cards, lies, group, KINDS};
})();
