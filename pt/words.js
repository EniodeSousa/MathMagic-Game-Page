// Small help with Portuguese grammar for sentences that the game puts together: gender, number, and "de" + "o" = "do".
const Pt = (() => {
  const big = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const HE = new Set('mapa problema dia poeta guarda guia pirata papa cinema planeta idioma sistema teorema lema programa tema chá sofá pá orixá demônio pajé artista geômetra fantasma pentagrama heptagrama eneagrama'.split(' ')), SHE = new Set('mão mãe flor luz voz vez raiz matriz noite ponte corrente serpente semente árvore nuvem torre chave rede carne água-viva lente cor dor mulher colher lebre nave avó neve sede paz cruz'.split(' '));
  /** Is this thing feminine? The article tells, or else the first word. */
  const f = s => { s = String(s).trim().toLowerCase(); let m; if (/^(a|as|uma|umas|minha|minhas|sua|suas|à|da|na)\s/.test(s)) return true; if (/^(o|os|um|uns|meu|meus|seu|seus|ao|do|no)\s/.test(s)) return false; m = s.split(/[\s,.-]/)[0]; const one = m.replace(/ões$/, 'ão').replace(/ns$/, 'm').replace(/zes$/, 'z').replace(/res$/, 'r').replace(/s$/, ''); return !HE.has(one) && (SHE.has(one) || SHE.has(m) || /(a|ã|ção|são|dade|gem|tude|ez)$/.test(one)); };
  const g = (s, he, she) => f(s) ? she : he;
  const join = (small, o, a) => s => { const m = /^(o|a|os|as) /i.exec(s); return m ? small + (/^o/i.test(m[1]) ? o : a) + (m[1].length > 1 ? 's' : '') + s.slice(m[1].length) : null; };
  const d = join('d', 'o', 'a'), n_ = join('n', 'o', 'a'), p = join('pel', 'o', 'a');
  const de = s => d(s) ?? 'de ' + s, em = s => n_(s) ?? (/^uma? /.test(s) ? 'n' + s : 'em ' + s), por = s => p(s) ?? 'por ' + s;
  const a = s => /^a /i.test(s) ? 'à' + s.slice(1) : /^as /i.test(s) ? 'às' + s.slice(2) : /^os? /i.test(s) ? 'ao' + s.slice(1) : 'a ' + s;
  /** "a frente de" + "o navio" → "a frente do navio". */
  const after = (words, s) => / de$/.test(words) ? words.slice(0, -2) + de(s) : / em$/.test(words) ? words.slice(0, -2) + em(s) : / a$/.test(words) ? words.slice(0, -1) + a(s) : `${words} ${s}`;
  const um = s => `${g(s, 'um', 'uma')} ${s}`;
  const N = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'], F = {0: 'nenhuma', 1: 'uma', 2: 'duas'};
  /** A number before a thing: dois sacos, duas pedras. */
  const n = (k, s) => { const i = N.indexOf(k) < 0 ? k : N.indexOf(k); return `${f(s) && F[i] || N[i] || i} ${s}`; };
  const pl = s => /(ão)$/.test(s) ? s.slice(0, -2) + 'ões' : /[aeiouãé]$/.test(s) ? s + 's' : /[aou]l$/.test(s) ? s.slice(0, -1) + 'is' : /m$/.test(s) ? s.slice(0, -1) + 'ns' : /[rz]$/.test(s) ? s + 'es' : s;
  /** A colour for a feminine thing: vermelho → vermelha. */
  const she = s => s.replace(/o$/, 'a');
  const CARD = {wolf: 'lobo', goat: 'cabra', moon: 'lua', sun: 'sol', crown: 'coroa', chain: 'corrente', flame: 'chama', drop: 'gota'}, card = s => CARD[s] || s;
  /** With its article: o cavalo, a onça. */
  const o = s => `${g(s, 'o', 'a')} ${s}`;
  /** Names that the rules use as keys, as they are shown. */
  const W = {
    arcane: 'magia arcana', fire: 'fogo', frost: 'gelo', wind: 'vento', lightning: 'raio', earth: 'terra', void: 'vazio', light: 'luz',
    bolt: 'dardo', burst: 'explosão', beam: 'feixe', control: 'controle', storm: 'tempestade',
    leaping: 'raio em cadeia', thunder: 'trovão', dizzying: 'tontura', stunning: 'paralisia', frightening: 'medo', panic: 'pânico', time: 'tempo', warding: 'escudo', hiding: 'invisibilidade', flight: 'voo', drawing: 'desenho', doubles: 'duplos', chance: 'sorte', growth: 'crescimento', combining: 'combinação',
    algebra: 'álgebra', geometry: 'geometria', analysis: 'análise', probability: 'probabilidade', combinatorics: 'combinatória', statistics: 'estatística',
    triangle: 'triângulo', pentagram: 'pentagrama', heptagram: 'heptagrama', enneagram: 'eneagrama', Wand: 'Varinha', Grimoire: 'Grimório', Robe: 'Manto', Hourglass: 'Ampulheta'}, w = s => W[s] || s, of = s => 'de ' + w(s);
  /** What the rules say in English. */
  const CORE = {
    'fills the Q.E.D. gauge twice as fast': 'enche a barra de Q.E.D. duas vezes mais rápido', 'burns for four more seconds and stops vampires from healing': 'queima por mais quatro segundos e impede os vampiros de se curar', 'slows the target': 'deixa o alvo lento',
    'throws the target back': 'joga o alvo para trás', 'interrupts a blow that is being wound up': 'interrompe um golpe que está sendo preparado', 'shakes the target off its feet': 'derruba o alvo',
    'drains the strength of its blows': 'tira a força dos golpes do alvo', 'exposes the target to all damage and stops vampires from healing': 'expõe o alvo a todo dano e impede os vampiros de se curar',
    'Lightning that leaps to two more creatures nearby.': 'Um raio que salta para mais duas criaturas por perto.',
    'A thunderclap: it shakes the target and hurts every creature around it.': 'Um trovão: derruba o alvo e fere todas as criaturas em volta dele.', 'A bracket is not closed.': 'Um parêntese não foi fechado.',
    'a number, such as 7, -3/2 or three halves': 'um número, como 7, -3/2 ou três meios', 'a number; roots, pi and e are allowed, as in 2 sqrt(3) pi or e^(-2)': 'um número; raízes, pi e e são permitidos, como em 2 sqrt(3) pi ou e^(-2)', 'a list of numbers, such as (1, -2, 1/3)': 'uma lista de números, como (1, -2, 1/3)', 'a polynomial in x, such as x^2 - 3x + 1/2': 'um polinômio em x, como x^2 - 3x + 1/2', 'one of the answers above': 'uma das respostas acima',
    'The target reels about, slow and dizzy, and every other blow of its goes wide.': 'O alvo cambaleia, lento e tonto, e erra um golpe em cada dois.',
    'The target cannot move or strike for a few seconds.': 'O alvo não consegue se mover nem atacar por alguns segundos.',
    'The target runs away from you.': 'O alvo foge de você.',
    'Every creature around you flees in terror and forgets to guard itself.': 'Todas as criaturas à sua volta fogem apavoradas e se esquecem de se proteger.',
    'Turns back the last five seconds of a fight. The dead stay dead, and you remember what you learned.': 'Faz voltar os últimos cinco segundos de uma luta. Quem caiu continua caído, e você se lembra do que aprendeu.',
    'Your shield: hold it up to stop most of a blow, or raise it just in time to parry. It never has to cool down.': 'Seu escudo: segure para conter a maior parte de um golpe, ou levante na hora exata para aparar. Ele nunca precisa esfriar.',
    'For six seconds no creature sees you, unless it bumps into you. Run away, or slip past the guards to a door or a cage. A spell, a punch or a blow gives you away.': 'Por seis segundos nenhuma criatura vê você, a não ser que esbarre em você. Fuja, ou passe pelos guardas até uma porta ou uma jaula. Um feitiço, um soco ou um golpe denuncia você.',
    'You fly without a mount, and cast while you fly. Under a roof, under trees and before the great ones you only float, out of reach of claws. The flight lasts longer with every level.': 'Você voa sem montaria, e lança feitiços voando. Debaixo de um teto, debaixo de árvores e diante dos grandes você só flutua, fora do alcance das garras. O voo dura mais a cada nível.',
    'You draw a figure on the ground, and creatures you have beaten rise from its points and fight for you. Every level teaches a harder figure, and every exercise you solve meanwhile makes them stronger and keeps them longer.': 'Você desenha uma figura no chão, e criaturas que você venceu surgem das pontas e lutam por você. Cada nível ensina uma figura mais difícil, e cada exercício que você resolve enquanto isso as deixa mais fortes e as faz ficar mais tempo.',
    'Doubles of you step out of you. They throw weaker copies of your spells, and the creatures cannot tell who is who. The great ones can.': 'Duplos saem de dentro de você. Eles lançam cópias mais fracas dos seus feitiços, e as criaturas não sabem quem é quem. Os grandes sabem.',
    'You toss a coin for everybody, three times. Each creature nearby may panic, and you and each of your friends may be healed. The odds get better with every level.': 'Você lança uma moeda por cada um, três vezes. Cada criatura por perto pode entrar em pânico, e você e cada um dos seus amigos podem ser curados. As chances melhoram a cada nível.',
    'Always at work: more health, more mana, and every spell hits harder. It grows with every level.': 'Age sempre: mais vida, mais mana, e todo feitiço bate mais forte. Cresce a cada nível.',
    'One spell in place of three: it throws the spells of your other three pages at once, even while they cool down, for half of their mana.': 'Um feitiço no lugar de três: lança de uma vez os feitiços das suas outras três páginas, mesmo enquanto esfriam, por metade da mana.',
    'a potion': 'uma poção', 'a bar of chocolate': 'uma barra de chocolate', 'a loaf of bread': 'um pão', 'a piece of meat': 'um pedaço de carne', 'a flask of water': 'um cantil de água', 'a bottle of wine': 'uma garrafa de vinho',
    'everything you cast does 10% more damage': 'tudo que você lança dá 10% mais dano', 'your spells act as if they were one level higher': 'seus feitiços agem como se fossem de um nível acima', 'you take 8% less damage': 'você leva 8% menos dano', 'your spells recover 8% faster': 'seus feitiços se recuperam 8% mais rápido',
    Algebrist: 'Algebrista', Geometer: 'Geômetra', Analyst: 'Analista', Probabilist: 'Probabilista', Combinatorist: 'Combinatorista', Statistician: 'Estatístico(a)',
    'this page of the grimoire is empty': 'Esta página do Grimório está vazia.', 'Your last spell backfired. Get your breath back first.': 'Seu último feitiço falhou. Primeiro recupere o fôlego.', 'Choose one of the answers above.': 'Escolha uma das respostas acima.',
    'The grimoire cannot read one of the symbols in your answer.': 'O Grimório não consegue ler um dos símbolos da sua resposta.', 'That expression is too large to read.': 'Essa expressão é grande demais para ler.', 'The number under the root is too large to read.': 'O número dentro da raiz é grande demais para ler.',
    'You cannot divide by zero.': 'Não se pode dividir por zero.', 'Please simplify: the grimoire cannot divide by a sum.': 'Simplifique, por favor: o Grimório não sabe dividir por uma soma.', 'The grimoire can only take the square root of a single non-negative number.': 'O Grimório só tira a raiz quadrada de um único número não negativo.',
    'Exponents must be plain numbers.': 'Os expoentes devem ser números simples.', 'The grimoire cannot read that exponent.': 'O Grimório não consegue ler esse expoente.', 'The answer seems to stop in the middle.': 'A resposta parece parar no meio.', 'The grimoire cannot make sense of that expression.': 'O Grimório não entende essa expressão.',
    'That expression is too deeply nested.': 'Essa expressão tem parênteses demais, uns dentro dos outros.', 'Two numbers stand side by side. Write the operation between them.': 'Dois números estão lado a lado. Escreva a operação entre eles.', 'Write an answer first.': 'Primeiro escreva uma resposta.',
    'The grimoire cannot make sense of the end of your answer.': 'O Grimório não entende o fim da sua resposta.', 'Those numbers are too large for the grimoire.': 'Esses números são grandes demais para o Grimório.', 'That is too long for an answer.': 'Isso é comprido demais para uma resposta.',
    'Every entry of the list must be a whole number or a fraction.': 'Cada número da lista deve ser um inteiro ou uma fração.', 'The grimoire expects a list of numbers, such as (1, -2, 1/3).': 'O Grimório espera uma lista de números, como (1, -2, 1/3).', 'The coefficients must be whole numbers or fractions.': 'Os coeficientes devem ser inteiros ou frações.',
    'That degree is too large for the grimoire.': 'Esse grau é grande demais para o Grimório.', 'Please simplify your answer to a single number.': 'Simplifique a resposta até um único número, por favor.', 'The answer is a number, not a formula in x.': 'A resposta é um número, não uma fórmula em x.', 'Here the grimoire expects a whole number or a fraction.': 'Aqui o Grimório espera um inteiro ou uma fração.'};
  const START = [['Quest finished: ', 'Missão cumprida: '], ['The grimoire does not know the word ', 'O Grimório não conhece a palavra ']];
  const core = s => { if (Object.hasOwn(CORE, s)) return CORE[s]; for (const [a, b] of START) if (s.startsWith(a)) return b + s.slice(a.length); return s; };
  const revive = (k, v) => typeof v === 'string' ? core(v) : v;
  /** An answer in Portuguese words, as the rules read it: "três meios" → "three halves", "2 raiz de 5" → "2 sqrt 5", "0,5" → "0.5". */
  const NUM = {zero: 'zero', um: 'one', uma: 'one', dois: 'two', duas: 'two', tres: 'three', quatro: 'four', cinco: 'five', seis: 'six', sete: 'seven', oito: 'eight', nove: 'nine', dez: 'ten', onze: 'eleven', doze: 'twelve', treze: 'thirteen', quatorze: 'fourteen', catorze: 'fourteen', quinze: 'fifteen', dezesseis: 'sixteen', dezessete: 'seventeen', dezoito: 'eighteen', dezenove: 'nineteen', vinte: 'twenty', trinta: 'thirty', quarenta: 'forty', cinquenta: 'fifty', sessenta: 'sixty', setenta: 'seventy', oitenta: 'eighty', noventa: 'ninety', cem: 'hundred', cento: 'hundred', duzentos: 'two hundred', trezentos: 'three hundred', quatrocentos: 'four hundred', quinhentos: 'five hundred', seiscentos: 'six hundred', setecentos: 'seven hundred', oitocentos: 'eight hundred', novecentos: 'nine hundred', mil: 'thousand'};
  const PART = {meio: 'half', meia: 'half', meios: 'halves', terco: 'third', tercos: 'thirds', quarto: 'quarter', quartos: 'quarters', quinto: 'fifth', quintos: 'fifths', sexto: 'sixth', sextos: 'sixths', setimo: 'seventh', setimos: 'sevenths', oitavo: 'eighth', oitavos: 'eighths', nono: 'ninth', nonos: 'ninths', decimo: 'tenth', decimos: 'tenths', centesimo: 'hundredth', centesimos: 'hundredths'};
  const SIGN = {mais: 'plus', menos: 'minus', vezes: 'times', sobre: 'over', raiz: 'sqrt', igual: 'equals', virgula: 'comma', negativo: 'minus'}, IDLE = new Set('de do da das dos a o as os exatamente simplesmente apenas'.split(' '));
  const read = (text, list) => {
    let s = String(text).trim(); if (!list) s = s.replace(/^([-−]?\d+),(\d+)$/, '$1.$2');
    if (!/[a-zà-ú]{2}/i.test(s)) return s;
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/raiz quadrada/g, 'raiz').replace(/ao quadrado/g, '^2').replace(/ao cubo/g, '^3').replace(/elevad[oa] a[o]?/g, '^').replace(/(dividid[oa]|multiplicad[oa]) por/g, m => m[0] === 'd' ? '/' : '*').replace(/por cento/g, '%').replace(/a resposta e /g, '').replace(/igual a /g, 'igual ');
    const t = s.match(/[a-z]+|[^a-z]+/g) || [], words = t.map(x => x), next = (i, d) => { let j = i + d; while (t[j] !== undefined && !t[j].trim()) j += d; return t[j] || ''; };
    for (let i = 0; i < t.length; i++) { const x = t[i];
      if (Object.hasOwn(NUM, x)) words[i] = NUM[x]; else if (Object.hasOwn(PART, x)) words[i] = PART[x]; else if (Object.hasOwn(SIGN, x)) words[i] = SIGN[x]; else if (IDLE.has(x)) words[i] = '';
      else if (x === 'e' && (Object.hasOwn(NUM, next(i, -1)) || /\d\s*$/.test(next(i, -1))) && /\s$/.test(t[i - 1] || '')) { const n = next(i, 1); if (Object.hasOwn(PART, n)) words[i] = 'and'; else if (Object.hasOwn(NUM, n)) words[i] = next(i + 2, 1) in PART ? 'and' : ''; } }
    return words.join('');
  };
  return {big, f, g, de, em, por, a, after, um, n, o, pl, she, card, w, of, core, revive, read};
})();
if (typeof module !== 'undefined') module.exports = Pt;
