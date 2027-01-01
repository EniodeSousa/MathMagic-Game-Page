// Riddles of pure logic for the cavern of the Lord of Lies: three doors that ask, and a demon who never says anything true.
// Every riddle is made up on the spot and thrown away again unless exactly one answer fits.
const Logic = (() => {
  const pick = l => l[Math.floor(Math.random() * l.length)], mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), big = s => s[0].toUpperCase() + s.slice(1), count = l => l.filter(Boolean).length;
  const rows = l => `<ul class="said">${l.map(([who, text, tone]) => `<li><b${tone ? ` style="background:${tone}${tone === '#f4b93a' ? ';color:#1a1440;text-shadow:none' : ''}"` : ''}>${who}</b><span>${text}</span></li>`).join('')}</ul>`;

  // ---------------------------------------------------------------- the first door: three masks, and each of them always tells the truth or always lies
  const MASKS = ["Cinza", "Osso", "Barro"], KINDS = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n & 1, n >> 1 & 1, n >> 2 & 1].map(Boolean));
  const group = t => { const l = MASKS.filter((_, i) => t[i]); return ["Nenhuma delas", `Só ${l[0]}`, l.join(" e "), "Todas as três"][l.length]; };
  const spoken = i => { const [j, k] = mix([0, 1, 2].filter(n => n !== i)), J = MASKS[j], K = MASKS[k]; return [[`${J} mente.`, t => !t[j]], [`${J} diz a verdade.`, t => t[j]], [`${J} e ${K} são da mesma espécie.`, t => t[j] === t[k]], [`${J} e ${K} não são da mesma espécie.`, t => t[j] !== t[k]], ["Exatamente uma de nós diz a verdade.", t => count(t) === 1], ["Exatamente duas de nós dizem a verdade.", t => count(t) === 2], [`Se ${J} diz a verdade, ${K} também diz.`, t => !t[j] || t[k]], [`${J} mente, ou ${K} mente.`, t => !t[j] || !t[k]], ["Todas nós mentimos.", t => !count(t)]]; };
  function masks() {
    for (;;) {
      const said = [0, 1, 2].map(i => pick(spoken(i))), fits = t => said.every(([, f], i) => f(t) === t[i]), good = KINDS.filter(fits); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 3) continue;
      return {who: "A primeira porta", text: "Há três máscaras penduradas na pedra. Cada uma sempre diz a verdade ou sempre mente. Quem diz a verdade?", hint: "Experimente: suponha que uma delas diz a verdade e veja o que se segue.", figure: rows(said.map(([s], i) => [MASKS[i], `“${s}”`])), options: KINDS.map(group), key: group(good[0]), said, words: true,
        no(n) { const t = KINDS.find(t => group(t) === n), i = said.findIndex(([, f], i) => f(t) !== t[i]); return `“${n}” não pode ser. ${MASKS[i]} ${t[i] ? "diria a verdade" : "mentiria"}, e mesmo assim a frase dela seria ${t[i] ? "falsa" : "verdadeira"}.`; }, yes: `Certo: ${group(good[0]).toLowerCase().replace(/cinza|osso|barro/g, big)}. As máscaras se calam, e a pedra afunda no chão.`};
    }
  }

  // ---------------------------------------------------------------- the second door: a key in one of four caskets, and only so many of the inscriptions are true
  const CASKETS = [["vermelho", '#e2382a'], ["azul", '#2f6fe0'], ["verde", '#1f8f55'], ["dourado", '#c9930a']], NUMBER = ["nenhuma", "uma", "duas", "três", "quatro"];
  function caskets() {
    for (;;) {
      const plain = i => { const [j, k] = mix([0, 1, 2, 3].filter(n => n !== i)), J = CASKETS[j][0], K = CASKETS[k][0]; return pick([["A chave está aqui dentro.", p => p === i], ["A chave não está aqui dentro.", p => p !== i], [`A chave está no cofre ${J}.`, p => p === j], [`A chave não está no cofre ${J}.`, p => p !== j], [`A chave está no cofre ${J} ou no ${K}.`, p => p === j || p === k], [`A chave não está aqui dentro nem no cofre ${J}.`, p => p !== i && p !== j]]); };
      const said = [0, 1, 2, 3].map(plain), i = pick([0, 1, 2, 3]), j = pick([0, 1, 2, 3].filter(n => n !== i)), f = said[j][1]; if (Math.random() < .6) said[i] = Math.random() < .5 ? [`O cofre ${CASKETS[j][0]} diz a verdade.`, f] : [`O cofre ${CASKETS[j][0]} mente.`, p => !f(p)];
      const k = pick([1, 1, 2, 3]), true_ = p => count(said.map(([, f]) => f(p))), good = [0, 1, 2, 3].filter(p => true_(p) === k); if (good.length !== 1 || new Set(said.map(s => s[0])).size < 4) continue;
      return {who: "A segunda porta", text: `A chave desta porta está num de quatro cofres. ${k > 1 ? `Exatamente ${NUMBER[k]} das inscrições são verdadeiras` : "Exatamente uma das inscrições é verdadeira"}. Onde está a chave?`, hint: "Examine os cofres um por um: se a chave estivesse neste, quantas inscrições seriam verdadeiras?", figure: rows(said.map(([s], i) => [big(CASKETS[i][0]), s, CASKETS[i][1]])), options: CASKETS.map(c => big(c[0])), key: big(CASKETS[good[0]][0]), said, k, words: true,
        no(n) { const p = CASKETS.findIndex(c => big(c[0]) === n), t = true_(p); return `Com a chave no cofre ${n.toLowerCase()}, ${t ? `${NUMBER[t]} das inscrições ${t > 1 ? 'seriam verdadeiras' : 'seria verdadeira'}` : "nenhuma das inscrições seria verdadeira"}, e não ${NUMBER[k]}.`; }, yes: `Certo. Lá está ela, no cofre ${CASKETS[good[0]][0]}, e ela serve.`};
    }
  }

  // ---------------------------------------------------------------- the third door: which cards must be turned to find out whether it lies?
  const DECKS = [() => [["um lobo", "wolf"], ["uma cabra", "goat"], ["um número par", String(2 * Math.ceil(Math.random() * 4))], ["um número ímpar", String(2 * Math.ceil(Math.random() * 4) + 1)]], () => [["uma lua", "moon"], ["um sol", "sun"], ["uma vogal", pick(['A', 'E', 'U'])], ["uma consoante", pick(['K', 'R', 'T'])]], () => [["uma coroa", "crown"], ["uma corrente", "chain"], ["um número acima de 5", String(6 + Math.floor(Math.random() * 4))], ["um número até 5", String(1 + Math.floor(Math.random() * 5))]], () => [["uma chama", "flame"], ["uma gota de água", "drop"], ["um triângulo", '△'], ["um quadrado", '□']]];
  function cards() {
    const deck = pick(DECKS)(), side = pick([0, 2]), a = pick([0, 1]), b = pick([0, 1]), P = deck[side + a], Q = deck[2 - side + b], N = deck[2 - side + 1 - b], shown = mix(deck), at = c => shown.indexOf(c), name = c => Pt.card(c[1]);
    const claim = pick([`Se há ${P[0]} de um lado, há ${Q[0]} do outro.`, `Toda carta com ${P[0]} tem ${Q[0]} do outro lado.`, `Nenhuma carta com ${P[0]} tem ${N[0]} do outro lado.`, `Só há ${P[0]} numa carta se há ${Q[0]} do outro lado.`]), pairs = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push([i, j]);
    const sets = [...pairs, [at(P)], [0, 1, 2, 3]], text = s => s.length === 4 ? "Todas as quatro" : s.length === 1 ? `Só ${name(shown[s[0]])}` : s.map(i => name(shown[i])).join(" e "), key = [at(P), at(N)].sort((x, y) => x - y);
    const figure = `<svg viewBox="0 0 372 122" role="img" aria-label="Quatro cartas: ${shown.map(name).join(', ')}">${shown.map((c, i) => `<g transform="translate(${4 + i * 93} 4)"><rect width="84" height="114" rx="9" fill="#fffaf0" stroke="#1f41b4" stroke-width="3"/>${Icons.card(c[1]) ? `<g transform="translate(9 ${c[1].length > 1 ? 9 : 24}) scale(1.375)">${Icons.card(c[1])}</g>${c[1].length > 1 ? `<text x="42" y="102" text-anchor="middle" font-family="Georgia, serif" font-size="21" fill="#0f1c56">${Pt.card(c[1])}</text>` : ''}` : `<text x="42" y="76" text-anchor="middle" font-family="Georgia, serif" font-size="56" fill="#0f1c56">${c[1]}</text>`}</g>`).join('')}</svg>`;
    return {who: "A terceira porta", text: `Cada carta tem ${deck[0][0]} ou ${deck[1][0]} de um lado, e ${deck[2][0]} ou ${deck[3][0]} do outro. A porta afirma: “${claim}” Que cartas você precisa virar para descobrir se ela mente?`, hint: "Pergunte a cada carta: alguma coisa atrás dela poderia tornar a frase falsa?", figure, options: sets.map(text), key: text(key), shown, P, N, claim, words: true,
      no(n) { const s = sets.find(s => text(s) === n); return !s.includes(at(P)) ? `Você deixou de virar esta: ${name(P)}. Com ${N[0]} atrás dela, a frase seria falsa.` : !s.includes(at(N)) ? `Você deixou de virar esta: ${name(N)}. Com ${P[0]} atrás dela, a frase seria falsa.` : `Duas bastavam: ${text(key)}. Nada atrás das outras poderia tornar a frase falsa.`; }, yes: `Certo: ${text(key)}. Só elas poderiam pegá-la na mentira. Era mentira, é claro.`};
  }
  const door = i => [masks, caskets, cards][i]();

  // ---------------------------------------------------------------- Falsum: whatever he says is false. What does that make true?
  const THINGS = [["lobos", "wolf", "preso"], ["portões", "portão", "aberto"], ["prisioneiros", "prisioneiro", "livre"], ["lampiões", "lampião", "aceso"], ["juramentos", "juramento", "cumprido"], ["guardas", "guarda", "vivo"]];
  /** The worlds are lists of up to four things, each with the property or without it. */
  const ALL = [1, 2, 3, 4].flatMap(n => Array.from({length: 2 ** n}, (_, m) => Array.from({length: n}, (_, i) => !!(m >> i & 1))));
  function general() {
    const [many, one, is] = pick(THINGS), all = [`Todos os ${many} estão ${Pt.pl(is)}`, w => w.every(Boolean)], none = [`Nenhum ${one} está ${is}`, w => !w.some(Boolean)], some = [`Pelo menos um ${one} está ${is}`, w => w.some(Boolean)], other = [`Pelo menos um ${one} não está ${is}`, w => !w.every(Boolean)], exact = [`Exatamente um ${one} está ${is}`, w => count(w) === 1], both = [`Alguns ${many} estão ${Pt.pl(is)}, e outros não`, w => w.some(Boolean) && !w.every(Boolean)];
    const [said, right, wrong, why] = pick([[`Todos os meus ${many} estão ${Pt.pl(is)}.`, other, [none, some], `Basta um ${one} que não esteja ${is} para a frase ser mentira. Dos outros, nada sabemos.`], [`Nenhum dos meus ${many} está ${is}.`, some, [all, other], `Basta um ${one} que esteja ${is} para a frase ser mentira. Dos outros, nada sabemos.`], [`Pelo menos um dos meus ${many} está ${is}.`, none, [all, exact], `Se um único estivesse ${is}, a frase seria verdade. Então não há nenhum assim.`], [`Pelo menos um dos meus ${many} não está ${is}.`, all, [none, both], `Se um único não estivesse ${is}, a frase seria verdade. Então todos estão.`]]);
    const claim = {[other[0]]: all, [some[0]]: none, [none[0]]: some, [all[0]]: other}[right[0]][1];
    return {said, claim, worlds: ALL, right, wrong, why};
  }
  const FACTS = [["o portão está aberto", "o portão está fechado"], ["a lua brilha", "a lua não brilha"], ["o fogo arde", "o fogo está apagado"], ["a chave é de ouro", "a chave não é de ouro"], ["o lobo dorme", "o lobo está acordado"], ["a ponte aguenta", "a ponte não aguenta"]];
  function joined() {
    const [[a, A], [b, B]] = mix(FACTS), and = (x, y, f) => [`${big(x)}, e ${y}`, f], pp = and(a, b, w => w[0] && w[1]), pn = and(a, B, w => w[0] && !w[1]), np = and(A, b, w => !w[0] && w[1]), nn = and(A, B, w => !w[0] && !w[1]);
    const [said, claim, right, wrong, why] = pick([
      [`${big(a)}, e ${b}.`, w => w[0] && w[1], [`${big(A)}, ou ${B}, ou as duas coisas`, w => !w[0] || !w[1]], [nn, np], "“E” é falso assim que uma das duas partes é falsa. Não precisam ser as duas."],
      [`${big(a)}, ou ${b}.`, w => w[0] || w[1], nn, [pn, np], "“Ou” só é falso se as duas metades são falsas."],
      [`Se ${a}, então ${b}.`, w => !w[0] || w[1], pn, [nn, np], "“Se ..., então ...” só é falso num caso: a primeira metade é verdade, e a segunda não é."],
      [`${big(a)} somente se ${b}.`, w => !w[0] || w[1], pn, [nn, np], "“Somente se” só falha num caso: a primeira metade é verdade, e a segunda não é."],
      [`${big(A)}, e ${B}.`, w => !w[0] && !w[1], [`${big(a)}, ou ${b}, ou as duas coisas`, w => w[0] || w[1]], [pp, pn], "A frase nega as duas coisas. Ela é falsa assim que uma delas é verdade."]]);
    return {said, claim, worlds: [0, 1, 2, 3].map(n => [!!(n & 1), !!(n >> 1)]), right, wrong, why};
  }
  const RINGS = ["vermelho", "amarelo", "azul"];
  /** Three inscriptions, and what he says about them is false, too. */
  function hearts() {
    const say = i => { const [j, k] = mix([0, 1, 2].filter(n => n !== i)); return pick([["Está aqui.", p => p === i], ["Não está aqui.", p => p !== i], [`Está embaixo do anel ${RINGS[j]}.`, p => p === j], [`Não está embaixo do anel ${RINGS[j]}.`, p => p !== j], [`Está aqui ou embaixo do anel ${RINGS[k]}.`, p => p === i || p === k]]); };
    const ABOUT = [["Pelo menos duas das inscrições são verdadeiras.", n => n >= 2, "no máximo uma é verdadeira"], ["No máximo uma das inscrições é verdadeira.", n => n <= 1, "pelo menos duas são verdadeiras"], ["Nenhuma das inscrições é verdadeira.", n => n === 0, "pelo menos uma é verdadeira"], ["Todas as três inscrições são verdadeiras.", n => n === 3, "pelo menos uma é falsa"], ["Pelo menos uma das inscrições é falsa.", n => n < 3, "todas as três são verdadeiras"]];
    for (;;) {
      const list = [0, 1, 2].map(say), [said, claim, so] = pick(ABOUT), n = p => count(list.map(([, f]) => f(p))), good = [0, 1, 2].filter(p => !claim(n(p))); if (good.length !== 1 || new Set(list.map(l => l[0])).size < 3) continue; const g = good[0], num = v => ["nenhuma", "uma", "duas", "todas as três"][v];
      return {said, so, list: list.map(([text, f], i) => ({text, f, ok: i === g, why: `Ele mente; então ${so}. Com o coração embaixo do anel ${RINGS[i]}, o número de verdadeiras seria: ${num(n(i))}. Ele estava embaixo do ${RINGS[g]}.`})), yes: `Ele mente; então ${so}. Só o anel ${RINGS[g]} serve.`, n, claim};
    }
  }
  function lies(stage, tones = []) {
    const paint = (q, list) => ({...q, list, figure: rows(list.map((o, i) => [big(RINGS[i]), o.text, tones[i]]))});
    if (stage === 2) { const q = hearts(); return paint({time: 55, title: `“Meu coração está embaixo de um destes anéis. ${q.said}”`, how: "A primeira frase está escrita na parede, então é verdadeira. A segunda é ele quem diz. Fique em cima do anel com o coração", say: "Ele tira alguma coisa do peito e a esconde.", yes: q.yes, late: `O tempo acabou. ${q.yes}`, q}, q.list); }
    const q = [general, joined][stage](), list = mix([q.right, ...q.wrong]).map(([text, holds]) => ({text, holds, ok: text === q.right[0], why: `Isso não se segue. ${q.why}`}));
    return paint({time: [34, 40][stage], title: `“${q.said}” O que é verdade com certeza?`, how: "Ele sempre mente. Fique em cima do anel cuja frase tem de ser verdade", say: ["“Eu nunca contei uma mentira na vida.”", "“Pode confiar em mim. Todo mundo confia.”"][stage], yes: q.why, late: `O tempo acabou. ${q.why}`, q}, list);
  }
  return {door, masks, caskets, cards, lies, group, KINDS};
})();
