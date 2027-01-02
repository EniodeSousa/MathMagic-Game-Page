// The browser version: moves bodies, draws, listens. Damage, cooldowns, spells, exercises and quests come from the C++ rules (bridge.cpp).
// Creatures follow the same steps as AMMEnemy in the Unreal version; distances here are metres.
(async () => {
  const $ = id => document.getElementById(id), PI = Math.PI, {sin, cos, hypot, min, max, abs, atan2} = Math;
  const el = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };
  const clamp = (v, a, b) => min(b, max(a, v)), pick = a => a[Math.floor(Math.random() * a.length)], range = (a, b) => a + Math.random() * (b - a);
  const turn = (from, to) => atan2(sin(to - from), cos(to - from));
  const waiting = (say, k) => { $('waitsay').textContent = say; document.querySelector('#wait .bar i').style.transform = `scaleX(${k})`; };
  const fail = say => { $('wait').hidden = false; waiting(say, 0); };
  if (!window.THREE) return fail('The 3D library did not load. Check the connection and open the page again.');

  // ================================================================ the rules
  let M;
  const loadScript = src => new Promise((yes, no) => { const s = el('script', {src, onload: yes, onerror: no}); document.body.append(s); });
  try { M = await MathMagicCore(); }
  catch (e) { try { await loadScript('core-plain.js'); M = await MathMagicCore(); } catch (e2) { return fail('This browser cannot run the rules of the game.'); } }
  const S = 'string', N = 'number', wrap = (n, r, ...a) => M.cwrap('mm_' + n, r, a), json = f => (...a) => JSON.parse(f(...a));
  const R = {
    file: wrap('file', null, S, S), has: wrap('has_file', N, S), init: wrap('init', S), start: wrap('new', null, N, N), name: wrap('name', null, S), address: wrap('address', S, S), load: wrap('load', S, S), save: wrap('save', S), hero: json(wrap('hero', S)), lines: json(wrap('lines', S)),
    notify: wrap('notify', null, S, S), riddle: wrap('riddle', N, S), chessWon: wrap('chess_won', N), chapter: wrap('chapter', S, S), deal: json(wrap('deal', S, N, S)), answer: json(wrap('answer', S, N, S, S, S)), asker: json(wrap('asker', S, S)), helpers: json(wrap('helpers', S, S)), help: wrap('help', N, S), slot: wrap('slot', null, N, S), floats: wrap('floats', N), tick: wrap('tick', null, N),
    dodge: wrap('dodge', N), nap: wrap('nap', null), ward: wrap('ward', N, N), potion: wrap('potion', N), chocolate: wrap('chocolate', N), olympiad: json(wrap('olympiad', S, S)), contest: json(wrap('contest', S, N, S)), contestMark: wrap('contest_mark', N, N, N), contestEnd: json(wrap('contest_end', S)), sat: wrap('sat', N), findPotion: wrap('find_potion', N), gift: wrap('gift', N, N), bag: json(wrap('bag', S)), consume: wrap('consume', N, N), discard: wrap('discard', N, N), spoils: json(wrap('spoils', S, S, N)), rest: wrap('rest', null, N, S), hide: wrap('hide', N), unveil: wrap('unveil', null), power: wrap('power', N), powerEnd: wrap('power_end', null), clones: wrap('clones', N), cloneCast: json(wrap('clone_cast', S, N)), tossFoe: wrap('toss_foe', N, N, N), tossFriend: wrap('toss_friend', N, N), heal: wrap('heal', N), cast: json(wrap('cast', S, N)), roaming: json(wrap('roaming', S, S)),
    spawn: wrap('spawn', N, S, N), remove: wrap('remove', null, N), foe: json(wrap('foe', S, N)), foeTick: wrap('foe_tick', null, N, N), goesWide: wrap('goes_wide', N, N), foeStagger: wrap('foe_stagger', null, N, N), foeDamage: wrap('foe_damage', N, N), blow: wrap('blow', N, N, N),
    hit: json(wrap('hit', S, N, N, N)), open: wrap('open', N, S), boss: wrap('boss', S, S), intro: json(wrap('intro', S, S)), flag: wrap('flag', N, S), people: json(wrap('people', S, S)), bless: json(wrap('bless', S, S)), knows: wrap('knows', N, S), lesson: json(wrap('class', S, S, N)), lessonSize: wrap('class_size', N, S), party: json(wrap('party', S)), allyCast: json(wrap('ally_cast', S, S, N, N)), facing: wrap('facing', null, S, N), calm: wrap('leave', null), defeat: wrap('defeat', null, N), past: wrap('past', N, N), rewind: wrap('rewind', N),
    items: json(wrap('items', S)), enchant: wrap('enchant', N, N), mounts: json(wrap('mounts', S)), bind: wrap('bind', N, S), mount: wrap('mount', N, S), ride: wrap('ride', N, N), draw: json(wrap('draw', S, N, N, N)), creatureHit: wrap('creature_hit', N, N, N, N)};
  const floats = R.floats() >> 2, F = i => M.HEAPF32[floats + i];
  const fetchText = async path => { const r = await fetch('data/' + path); if (!r.ok) throw new Error(path + ' ' + r.status); return r.text(); };
  try {
    const names = ['spells.json', 'enemies.json', 'world.json', 'mounts.json', 'quests.json']; let done = 0;
    await Promise.all(names.map(async n => { R.file(n, await fetchText(n)); waiting('Reading the grimoire', .1 + .15 * ++done); }));
    const wrong = R.init(); if (wrong) throw new Error(wrong);
  } catch (e) { return fail('The grimoire could not be read (' + e.message + '). Open the page again.'); }
  /** The exercises of the hero's level, fetched once. */
  async function chapter(who = '') { if (who === 'imo') return; const p = R.chapter(who); if (!R.has(p)) R.file(p, await fetchText(p)); }

  // ================================================================ saving: here at once, and in the player's own storage on claude.ai
  // Every hero has a save of their own. KEY holds the one played last; the first hero of an older version of the game is called 'save'.
  const KEY = 'mathmagic.save', ONE = 'mathmagic.hero.', box = {get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }, keys() { try { return Object.keys(localStorage); } catch { return []; } }};
  /** A saved hero as it is found here or in the store, whatever its age. One that was removed is kept as a note that it is gone. */
  function record(x, id) {
    if (!x || typeof x !== 'object') return null; const at = +x.at || 0; if (x.gone) return {id, at, gone: true, text: ''}; if (typeof x.text !== 'string' || !x.text) return null;
    let old = {}; if (!Number.isInteger(x.field) || !x.level) try { old = JSON.parse(x.text).hero || {}; } catch { /* told when it is chosen */ }
    const h = {id, at, text: x.text, who: String(x.who || 'Saved game'), name: String(x.name || ''), place: String(x.place || ''), field: +(x.field ?? old.field) || 0, level: +(x.level || old.level) || 1}; if (x.deeds && typeof x.deeds === 'object') h.deeds = {...x.deeds}; return h;
  }
  const heroes = {}, dirty = new Set(); for (const k of box.keys()) if (k.startsWith(ONE)) { const h = record(box.get(k), k.slice(ONE.length)); if (h) heroes[h.id] = h; }
  let store = null, found = null, writing = false, away = 'asking', playing = false, heroId = '', deeds = {}, saved = null;
  const put = h => { heroes[h.id] = h; box.set(ONE + h.id, h); }, roster = () => Object.values(heroes).filter(h => !h.gone).sort((a, b) => b.at - a.at);
  { const x = box.get(KEY), h = record(x, String(x?.id || 'save')); if (h && h.at >= (heroes[h.id]?.at || 0)) put(h); saved = roster()[0] || null; }
  async function push() {
    const id = [...dirty].find(id => !(found && id === heroId)); if (!store || writing || !id) return;
    writing = true; dirty.delete(id); let ok = true;
    try { const {id: _, ...body} = heroes[id]; await store.doc(id).set(body); if (away !== 'there') { away = 'there'; showKept(); } } catch (e) { ok = false; dirty.add(id); if (e?.code === 'invalid_argument') { store = null; away = 'here'; showKept(); } }
    writing = false; if (ok) push();
  }
  setInterval(push, 5000);
  function save() { if (!playing) return; const h = hero; saved = {id: heroId, text: R.save(), at: Date.now(), who: `${h.name || h.title}, level ${h.level}`, name: h.name, place: here === 'trail' ? '' : aboard() ? 'ship' : here, field: FIELDS.findIndex(f => f[0] === h.field), level: h.level, deeds: {...deeds}}; put(saved); box.set(KEY, saved); dirty.add(heroId); }
  /** What this hero has seen and opened: the first voyage, the gates of the workshops, the last fire on the way home. */
  function deed(k, v) { deeds[k] = v; if (!playing || !saved) return; saved.deeds = {...deeds}; put(saved); box.set(KEY, saved); dirty.add(heroId); }
  /** Older versions kept that for the whole browser. */
  const oldDeeds = () => Object.fromEntries(box.keys().map(k => k.slice(10)).filter(k => /^(sailed|sat|falsum|camp|lock\..+|sea\..+)$/.test(k)).map(k => [k, box.get('mathmagic.' + k)]));
  addEventListener('visibilitychange', () => { if (document.hidden) { save(); push(); if (state === 'play') openMenu(); } });
  let begunFrom = 0; // when the game being played was last saved, as it was loaded
  let titleUp; const upNow = new Promise(r => { titleUp = r; }); // the store may answer before the title page is there
  (async () => {
    try {
      const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      const id = db && user && await user.id(); if (!id) { away = 'here'; return showKept(); }
      const all = db.collection('data/users/' + id); let snap = await all.get();
      for (let i = 0; i < 5 && snap.metadata?.fromCache; i++) { await new Promise(r => setTimeout(r, 2000)); snap = await all.get(); }
      if (snap.metadata?.fromCache) { away = 'here'; return showKept(); } // never write over saves that were not read
      const may = await Promise.resolve(user.can?.('data.write')).catch(() => null); await upNow; // visitors from outside may read the store and not write to it
      const there = {}; for (const d of snap.docs) { const h = record(d.data(), d.id); if (h) there[d.id] = h; }
      for (const h of Object.values(there)) {
        if (playing && h.id === heroId) { if (!h.gone && h.at > begunFrom) found = h; } // the menu asks which to keep, as soon as nobody is talking
        else if (h.at > (heroes[h.id]?.at || 0)) put(h);
      }
      for (const h of Object.values(heroes)) if (there[h.id] ? h.at > there[h.id].at : !h.gone) dirty.add(h.id);
      if (may === false) away = 'here'; else { store = all; away = may || snap.docs.length ? 'there' : 'asking'; } if (!playing) { saved = roster()[0] || null; showHeroes(); } showKept(); push();
    } catch { away = 'here'; showKept(); /* the game is still kept in this browser */ }
  })();
  window.claude?.hot?.snapshot?.(() => { save(); return {saved}; });

  // ================================================================ sound
  const sound = {on: box.get('mathmagic.sound') !== false, ctx: null, got: {}, music: null, playing: ''};
  function wake() { if (!sound.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; sound.ctx = new C(); for (const n of ['cast', 'hit', 'dodge', 'parry', 'solved', 'fizzle', 'page', 'levelup', 'thunder', 'rewind']) clip(n); } if (sound.ctx.state === 'suspended') sound.ctx.resume().catch(() => {}); }
  function clip(n) { return sound.got[n] ||= fetch('audio/' + n + '.wav').then(r => r.arrayBuffer()).then(b => new Promise((y, x) => sound.ctx.decodeAudioData(b, y, x))).catch(() => null); }
  async function play(n, gain = .5) { if (!sound.on || !sound.ctx) return; const b = await clip(n); if (!b) return; const s = sound.ctx.createBufferSource(), g = sound.ctx.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g).connect(sound.ctx.destination); s.start(); }
  /** Fire, made here from noise: a low roar that follows the nearest flame, and now and then a crack. */
  let roar = null; const noise = c => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .0009 ? 5 : .5); const s = c.createBufferSource(); s.buffer = b; return s; };
  function crackle(k) {
    if (!sound.ctx || (!roar && k <= 0)) return; if (!sound.on) k = 0;
    if (!roar) { const c = sound.ctx, s = noise(c), f = c.createBiquadFilter(), g = c.createGain(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); roar = {s, g, k: 0}; }
    if (Math.abs(roar.k - k) > .02 || !k && roar.k) { roar.k = k; roar.g.gain.setTargetAtTime(k * .3, sound.ctx.currentTime, .3); }
  }
  /** Water on something very hot. */
  function hiss() { if (!sound.on || !sound.ctx) return; const c = sound.ctx, t = c.currentTime, s = noise(c), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(5200, t + 1.3); g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + 1.5); }
  /** The ferry bell: a struck bronze, made here from its partials. */
  function toll(gain = .5) { if (!sound.on || !sound.ctx) return; const c = sound.ctx, t = c.currentTime; for (const [k, v, d] of [[.5, .5, 5], [1, 1, 4], [1.19, .55, 3], [1.5, .35, 2.4], [2, .5, 2], [2.74, .3, 1.2], [4.07, .18, .6]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 392 * k; g.gain.setValueAtTime(gain * v * .35, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d); } }
  async function music(n) {
    if (sound.playing === n || !sound.ctx) return; sound.playing = n;
    if (sound.music) { const m = sound.music; m.g.gain.setTargetAtTime(0, sound.ctx.currentTime, .5); setTimeout(() => m.s.stop(), 2500); sound.music = null; }
    if (!n || !sound.on) return;
    const b = await clip(n); if (!b || sound.playing !== n) return;
    const s = sound.ctx.createBufferSource(), g = sound.ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(.28, sound.ctx.currentTime, .8); s.connect(g).connect(sound.ctx.destination); s.start(); sound.music = {s, g};
  }

  // ================================================================ the scene
  const T = THREE, scene = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .1, 460);
  let gl; try { gl = new T.WebGLRenderer({canvas: $('view'), antialias: true, powerPreference: 'high-performance'}); } catch { return fail('This browser cannot show 3D graphics.'); }
  let sharp = min(devicePixelRatio || 1, 2);
  function fit() { gl.setPixelRatio(sharp); gl.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 72 : 58; camera.updateProjectionMatrix(); }
  addEventListener('resize', fit);
  waiting('Growing the jungle', .9); await new Promise(r => setTimeout(r, 30));
  // the places that exist so far; each is built the first time it is needed
  const lands = {}, ground = (x, z) => land.ground(x, z); let land = null, here = '';
  const BUILD = {trail: () => Art.jungle(), town: () => Town.build(), school: () => School.build(Object.fromEntries([['analysis', 'Hall of Limits'], ...R.people('school').filter(p => p.hall).map(p => [p.field, p.hall])])), castle: () => Castle.build(), cavern: () => Cavern.build(), village: () => Village.build(), port: () => Port.build(), river: () => River.build(), india: () => India.build(R.people('india').find(p => p.hall)?.hall), china: () => China.build(R.people('china').find(p => p.hall)?.hall), japan: () => Japan.build(R.people('japan').find(p => p.hall)?.hall), egypt: () => Egypt.build(R.people('egypt').find(p => p.hall)?.hall), europe: () => Goettingen.build(R.people('europe').find(p => p.hall)?.hall), usa: () => NewEngland.build(R.people('usa').find(p => p.hall)?.hall), africa: () => Africa.build(R.people('africa').find(p => p.hall)?.hall), greece: () => Greece.build(R.people('greece').find(p => p.hall)?.hall), russia: () => Altai.build(R.people('russia').find(p => p.hall)?.hall), mesopotamia: () => Babylon.build(R.people('mesopotamia').find(p => p.hall)?.hall), ocean: () => Sea.build(), ...Object.fromEntries(Realms.IDS.map(id => [id, () => Realms.build(id)])), valley: () => Valley.build(), cave: () => Cave.build()};
  /** What the olympiad needs in a school abroad, and the way to whoever has to be set free: [x, z, turn] each, and where the guide stands. */
  const SITES = {
    india: {contest: [-0.6, -2.8, -PI / 2], where: 'in the middle of the village', gate: [-16.8, 30.8, PI], guide: [-14.1, 29.0, -17.8, 21.8], tone: ['#c98a4a', '#a8321f', '#ffe9b0']},
    china: {contest: [2.4, 1.6, 0], where: 'beside the canal', gate: [18.4, 35.6, PI], guide: [21.1, 33.8, 17.4, 26.6], tone: ['#7a2f24', '#c8261f', '#ffe9b0']},
    japan: {contest: [-2.8, 26, -PI / 2], where: 'among the maples', gate: [-15.2, -38, 0], guide: [-12.5, -36.2, -16.2, -29.0], tone: ['#c8322a', '#1f2434', '#fff6dc']},
    egypt: {contest: [6.6, 26, -PI / 2], where: 'at the edge of the fields', gate: [16.8, -36.4, 0], guide: [19.5, -34.6, 15.8, -27.4], tone: ['#c8a04a', '#24508a', '#fff2d0']},
    europe: {contest: [.4, 16.4, -PI / 2], where: 'by candlelight in the snow', gate: [-39.2, -36.4, 0], guide: [-36.5, -34.6, -40.2, -27.4], tone: ['#4a2f22', '#2f5a44', '#fff0c0']},
    usa: {contest: [-0.6, -1.2, -PI / 2], where: 'on the green', gate: [-20, 40.4, PI], guide: [-17.3, 38.6, -21.0, 31.4], tone: ['#5a3a26', '#8a2f2a', '#fff2d0']},
    africa: {contest: [11.6, 30.8, -PI / 2], where: 'on the sand beside the town', gate: [-15.2, 40.4, PI], guide: [-12.5, 38.6, -16.2, 31.4], tone: ['#8a5a33', '#3f6fae', '#fff6dc']},
    greece: {contest: [-2.8, 5.2, -PI / 2], where: 'in the middle of the square', gate: [-40.8, -20.4, 0], guide: [-38.1, -18.6, -41.8, -11.4], tone: ['#f3ead6', '#1f5fa8', '#fffaf0']},
    russia: {contest: [2.6, 5.2, -PI / 2], where: 'in the middle of the village', gate: [2.4, -17.6, 0], guide: [5.1, -15.8, 1.4, -8], tone: ['#7a5236', '#2f5f9a', '#f4fbff']},
    mesopotamia: {contest: [1, 5.2, -PI / 2], where: 'in the middle of the town', gate: [-10.4, 32.4, PI], guide: [-7.7, 30.6, -11.4, 23.4], tone: ['#c98a5a', '#24509a', '#ffe08a']},
    england: {contest: [-1.8, -3.3, 0], where: 'right here on the beach'}};
  function dress(id, l) {
    const s = SITES[id], o = R.olympiad(id), way = Realms.IDS.find(r => Realms.TALES[r].hub === id); if (Spirits.TALES[id]) { l.haunt = Spirits.haunt(id, l.ground); l.group.add(l.haunt.group); l.acts ||= []; for (const o of l.haunt.list) { const [x, z] = o.stand || o.at; l.acts.push({x, z, r: o.stand ? 3.2 : o.r || 3, run: 'haunt', i: o.i, say: `Face ${o.n.replace(/^(The|An|A) /, w => w.toLowerCase())}`}); } } for (const c of Chess.PLAYERS[id] || []) { School.LOOKS[c.id] = c.look; c.seat = Chess.table(l, c.at); } if (!s) return l; l.doors ||= [];
    if (s.contest && Contest.PLACES.includes(id)) { const [x, z, turn] = s.contest, c = Contest.build(id, [x, z], turn, l.ground(x, z), o.name); l.group.add(c.group); l.solids.push(...c.solids); l.seat = c.seat; l.acts.push({x, z, r: 2, run: 'contest', say: `Sit ${o.name.replace(/^The/, 'the')}`}); }
    if (s.gate && way) { const [x, z, turn] = s.gate, A = Realms.TALES[way], c = Contest.gate([x, z], turn, l.ground(x, z), Realms.NAMES[way], s.tone || ['#8a5a33', '#1f41b4', '#fff6dc']); l.group.add(c.group); l.solids.push(...c.solids); l.doors.push({to: way, x: x - sin(turn) * .6, z: z - cos(turn) * .6, r: 2, say: A.door, shut: ''}); l.entry[way] = [x + sin(turn) * 3.4, z + cos(turn) * 3.4, turn + PI]; l.guide = [A.guide[0], s.guide]; }
    return l;
  }
  function show3d(id) { const l = lands[id] ||= dress(id, BUILD[id]()); if (l === land) return; if (land) scene.remove(land.group); land = l; here = id; scene.add(l.group); scene.fog = l.fog; if (thinned && !l.thinned) { l.thinned = true; l.thin(); } }
  let thinned = false; show3d('trail');
  fit();

  // sparks: one cloud of points, reused
  const COUNT = 700, sp = new Float32Array(COUNT * 3).fill(-99), sc = new Float32Array(COUNT * 3), sparks = Array.from({length: COUNT}, () => ({life: 0})); let nextSpark = 0;
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
  const cloudOfSparks = new T.Points(sg, new T.PointsMaterial({map: Art.dotTex, size: .34, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending})); cloudOfSparks.frustumCulled = false; scene.add(cloudOfSparks);
  const tone = new T.Color();
  function spark(x, y, z, color, n = 1, push = 1, life = .5, fall = 0) { tone.set(color); for (let i = 0; i < n; i++) { const s = sparks[nextSpark = (nextSpark + 1) % COUNT]; Object.assign(s, {x, y, z, vx: range(-push, push), vy: range(-push * .4, push), vz: range(-push, push), life, all: life, r: tone.r, g: tone.g, b: tone.b, fall}); } }
  const effects = [];
  const glow = (color, opacity = .8) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, fog: false});
  const sphere = new T.IcosahedronGeometry(1, 2), pipe = new T.CylinderGeometry(1, 1, 1, 6, 1, true), ringGeo = new T.RingGeometry(.86, 1, 40);
  function fx(mesh, life, step) { scene.add(mesh); effects.push({mesh, life, all: life, step}); }
  function flash(x, y, z, r, color, life = .4) {
    const m = new T.Mesh(sphere, glow(color, .5)); m.position.set(x, y, z); fx(m, life, k => { m.scale.setScalar(r * (1 - k * k)); m.material.opacity = .5 * k; });
    if (r > 1.5) { const g = new T.Mesh(ringGeo, glow(color, .9)); g.rotation.x = -PI / 2; g.position.set(x, ground(x, z) + .12, z); fx(g, life * 1.3, k => { g.scale.setScalar(r * (1.1 - k * k)); g.material.opacity = k; }); }
    spark(x, y, z, color, min(40, 8 + r * 7), 2 + r * 1.6, life * 1.6, 3);
  }
  const A = new T.Vector3(), B = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function tube(a, b, r, color, life) { const m = new T.Mesh(pipe, glow(color, .95)); A.subVectors(b, a); const l = A.length(); m.position.copy(a).addScaledVector(A, .5); m.quaternion.setFromUnitVectors(UP, A.normalize()); fx(m, life, k => { m.scale.set(r * k, l, r * k); m.material.opacity = k; }); return m; }
  function bolt(a, b, color, r = .07) { let from = a.clone(); const n = 7; for (let i = 1; i <= n; i++) { const to = a.clone().lerp(b, i / n); if (i < n) to.add(B.set(range(-.5, .5), range(-.3, .3), range(-.5, .5))); tube(from, to, r, color, .28); tube(from, to, r * .4, '#fff', .34); from = to; } }

  // ================================================================ state
  let state = 'title', hero = null, slotCool = [0, 0, 0, 0], clock = 0;
  const me = {x: 0, z: 0, y: 0, yaw: -PI / 2, up: 0, vy: 0, roll: 0, rx: 0, rz: 0, speed: 0, lock: 0, body: null, down: 0, bumped: 0, sit: 0, high: 0};
  const cam = {yaw: -PI / 2, pitch: .2, x: 0, y: 3, z: 0, free: 0, far: 5.6, shift: 0};
  const input = {x: 0, z: 0, keys: new Set(), ward: false, rise: false, sink: false};
  let steed = null, stable = [], dens = []; // who carries the hero, who could, and those still wild
  let foes = [], shots = [], target = null, aim = false, facingWait = 0, calm = 0, respawn = 0, past = new Map(), warned = {};
  const color = e => Art.ELEMENT[e] || '#fff', schoolColor = () => Art.SCHOOL[hero.field];
  const alive = () => foes.filter(f => !f.dead);

  // ---------------------------------------------------------------- words on the screen
  let noteLeft = 0;
  function note(s, sec = 3.4) { $('note').textContent = s; $('note').style.opacity = 1; noteLeft = sec; clearOfGoal(); }
  /** A riddle with a picture makes the panel tall: then the spoken line goes below it, not over it. */
  function clearOfGoal() { const n = $('note'), g = $('goal'); n.style.top = ''; if (!g.classList.contains('ask')) return; const a = n.getBoundingClientRect(), b = g.getBoundingClientRect(); if (a.height && a.left < b.right && a.top < b.bottom + 6) n.style.top = `${Math.round(b.bottom + 8)}px`; }
  const floaters = [];
  function floater(x, y, z, text, c = '#fff', big = 1) { if (floaters.length > 22) floaters.shift().e.remove(); const e = el('div', {className: 'f', textContent: text}); e.style.color = c; e.style.fontSize = 24 * big + 'px'; $('marks').append(e); floaters.push({e, x: x + range(-.3, .3), y, z, age: 0}); }
  function onScreen(x, y, z) { A.set(x, y, z).project(camera); return A.z < 1 && abs(A.x) < 1.15 ? [(A.x + 1) / 2 * innerWidth, (1 - A.y) / 2 * innerHeight] : null; }
  const lines = []; let then = null, opened = 0; // when the first line appeared: the tap that starts a talk must not turn its page
  function hear() { const l = R.lines(); if (!l.length) return; lines.push(...l); if (state === 'play') talk(); }
  function talk() {
    while (lines.length && !lines[0].who) { const l = lines.shift(); note(l.text, 5); play('levelup', .3); }
    if (!lines.length) { if (state === 'talk') state = 'play'; $('talk').hidden = true; if (then) { const f = then; then = null; f(); } return; }
    if (state !== 'talk') opened = performance.now(); state = 'talk'; release(); $('talk').hidden = false; for (const [tag, text] of [['b', lines[0].who], ['span', lines[0].text]]) $('talk').querySelector(tag).textContent = text.includes('{') ? R.address(text) : text;
  }
  $('talk').firstElementChild.onclick = () => { if (performance.now() - opened < 350) return; lines.shift(); play('page', .3); talk(); };

  // ---------------------------------------------------------------- the hero's side of the screen
  /** Where a long word may be split, so that it fits on a button: Homomor-phic. */
  const soft = s => s.replace(/[A-Za-z]{9,}/g, w => w.replace(/([aeiouy][^aeiouy]?)(?=(?:ph|th|ch|sh|[^aeiouy])[aeiouy][a-z])/gi, '$1\u00ad'));
  let purse = null; // the magic dust, and what it has been put into
  function weigh() {
    const was = purse, more = was && playing ? R.items().dust - was.dust : 0; purse = R.items(); if (more <= 0) return;
    floater(me.x, me.y + 2.9, me.z, `+${more} g of magic dust`, '#ffe08a', 1.3); play('levelup', .4); for (let i = 0; i < 5; i++) spark(me.x, me.y + .6 + i * .3, me.z, i % 2 ? '#ffe08a' : '#fff6da', 14, 2.4, 1.6, -1);
    if (!was.dust) lines.push({who: 'The Grimoire', text: `Do not sneeze! That is magic dust, ${more} grams of it. Only the great creatures of the sea and the air have any. I keep it between my pages: you find it at the top of the Spells page.`});
  }
  /** The hero's face next to the bars: the head of the hero who walks about, seen from the front. */
  let faced = '';
  function portrait(c) {
    if (faced === c) return; faced = c;
    const N = 168, out = $('face').getContext('2d'), to = new T.WebGLRenderTarget(N, N, {samples: 4}), set = new T.Scene(), cam = new T.PerspectiveCamera(15.5, 1, .1, 10), body = Art.hero(c, {face: true}), px = new Uint8Array(N * N * 4), pic = out.createImageData(N, N), before = gl.getRenderTarget(), clear = gl.getClearColor(new T.Color()).clone(), alpha = gl.getClearAlpha();
    const key = new T.DirectionalLight('#fff0d8', 2.4); key.position.set(-2, 2.2, -4); set.add(new T.HemisphereLight('#eef2ff', '#a88a78', 2), key, body.root);
    cam.position.set(-.34, 1.62, -2.35); cam.lookAt(0, 1.66, 0);
    gl.setRenderTarget(to); gl.setClearColor(new T.Color(c).lerp(new T.Color('#fff'), .72), 1); gl.clear(); gl.render(set, cam); gl.readRenderTargetPixels(to, 0, 0, N, N, px); gl.setRenderTarget(before); gl.setClearColor(clear, alpha);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let i = 0; i < 4; i++) { const v = px[((N - 1 - y) * N + x) * 4 + i]; pic.data[(y * N + x) * 4 + i] = i < 3 ? 255 * (v / 255) ** (1 / 2.2) : 255; }
    out.putImageData(pic, 0, 0); to.dispose(); set.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
  }
  function refresh() {
    hero = R.hero(); stable = R.mounts(); me.body?.armed(hero.wand > 0); weigh();
    portrait(schoolColor()); $('lvn').textContent = hero.level; $('lv').ariaLabel = `${hero.name || hero.title}, level ${hero.level}`; $('nm').textContent = hero.name || hero.title;
    document.querySelector('#xp i').style.transform = `scaleX(${hero.needed ? hero.experience / hero.needed : 1})`;
    if (state !== 'title' && land.wild && hero.quests.some(q => { const g = stepOf(q); return g?.event === 'travel' && g.target === here; })) { R.notify('travel', here); hero = R.hero(); }
    findGoal(); haunts(); sayGoal();
    $('slots').replaceChildren(...hero.slots.map((s, i) => {
      const b = el('button', {ariaLabel: s ? `Spell ${i + 1}: ${s.name}, ${s.mana} mana` : `Spell ${i + 1}: blank page`}, ...(s ? [el('span', {className: 'pic', innerHTML: Icons.spell(s)}), el('span', {className: 'nm', textContent: soft(s.name)})] : ['Blank page'])); if (s) b.classList.add('art');
      if (s && s.element === steed?.m.element) b.classList.add('boost');
      if (s) { b.style.setProperty('--c', color(s.element)); b.append(el('span', {className: 'mp', textContent: s.mana}), el('span', {className: 'mark'}), el('span', {className: 'cd', hidden: true})); } else b.style.opacity = .55;
      slotHand(b, i); return b;
    }));
    for (const [id, s] of [['ward', hero.ward], ['veil', hero.veil], ['time', hero.time], ['power', hero.power]]) { const b = $(id); b.classList.toggle('pict', !!s); if (s && b.dataset.spell !== s.id) { b.dataset.spell = s.id; b.style.setProperty('--c', color(s.element)); b.style.setProperty('--pic', Icons.address(s)); } }
    $('time').hidden = !hero.time; $('veil').hidden = !hero.veil; $('power').hidden = !hero.power; $('ward').classList.toggle('none', !hero.ward);
  }
  const press = (b, down, up) => { b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); down(e); }); if (up) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, up); b.addEventListener('click', e => { if (e.detail === 0) { down(e); up?.(e); } }); };

  /** A tap casts at once. A finger that slides first turns the view, and the spell leaves when the finger does. */
  function slotHand(b, i) {
    let at = null; b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); at = {id: e.pointerId, x: e.clientX, y: e.clientY}; b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
    b.addEventListener('pointermove', e => { if (at?.id !== e.pointerId || state !== 'play') return; turnView(e.clientX - at.x, e.clientY - at.y); at.x = e.clientX; at.y = e.clientY; });
    b.addEventListener('pointerup', e => { if (at?.id !== e.pointerId) return; at = null; b.classList.remove('held'); cast(i); }); b.addEventListener('pointercancel', () => { at = null; b.classList.remove('held'); });
    b.addEventListener('click', e => { if (e.detail === 0) cast(i); });
  }

  let mana = 0, seen = 0, dotted = '', sighted = null;
  let bars = {};
  const bar = (id, k) => { k = clamp(k, 0, 1); if (abs((bars[id] ?? -1) - k) > .004) { bars[id] = k; document.querySelector('#' + id + ' i').style.transform = `scaleX(${k})`; } };
  const show = (id, on) => { if ($(id).hidden === on) $(id).hidden = !on; };
  const words = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  let foeShown = '', reeling = false, warded = false, hidden = false;
  /** Whoever does not sleep has less mana: a half of it on the second day, a third on the third. */
  const DAY = 1200, PART = ['', 'all', 'half', 'a third', 'a quarter', 'a fifth'], left_ = d => PART[d] || `one ${d}th`; let waking = 0;
  function sleepy() {
    const d = F(23), yawn = d > 1 || F(24) > DAY * .8; show('tired', yawn); if (yawn) words($('tired'), d > 1 ? `Day ${d} without sleep` : 'Tired: find a bed'); const gone = `${(100 - 100 / d).toFixed(1)}%`; if ($('mp').style.getPropertyValue('--gone') !== gone) $('mp').style.setProperty('--gone', gone);
    const now = d + (yawn ? .5 : 0); if (now > waking && waking && state === 'play' && !me.down) note(d > 1 ? `You have not slept for ${d > 2 ? 'days' : 'a whole day'}. Until you do, there is only ${left_(d)} of your mana.` : 'You are getting tired. Whoever does not sleep before the day is over has only half of their mana tomorrow.', 6); waking = now;
  }
  function hud() {
    mana = F(13); bar('hp', F(0) / F(1)); bar('mp', mana / F(14)); bar('qe', F(2) / 100); show('qed', F(2) >= 100);
    words($('pot'), 'Potion ' + F(3)); words($('bagb'), `Bag ${F(20)}/20`); $('bagb').classList.toggle('full', F(20) >= 20); show('choc', F(17) > 0); if (F(17) > 0) words($('choc'), 'Chocolate ' + F(17)); sleepy(); show('cheer', F(18) > 0); if (F(18) > 0) words($('cheer'), `Encouraged: ${Math.ceil(F(18))}`); reeling = F(4) > 0; show('reel', reeling); if (reeling) { bar('reel', F(5)); words($('reel').firstElementChild, foes.some(f => f.hunt && !f.dead) ? 'Backfired! Roll clear' : 'Backfired! Catch your breath'); }
    $('slots').classList.toggle('off', reeling); for (const b of ['atk', 'ward', 'lock']) $(b).classList.toggle('off', reeling && b !== 'lock');
    warded = F(7) > 0; const was = hidden; hidden = F(15) > 0; if (was !== hidden) glass(was);
    [...$('slots').children].forEach((b, i) => {
      const s = hero.slots[i], cd = b.querySelector('.cd'); if (!s) return;
      slotCool[i] = F(8 + i); const on = slotCool[i] > 0; if (cd.hidden === on) cd.hidden = !on; if (on) { words(cd, String(Math.ceil(slotCool[i]))); cd.style.transform = 'none'; }
      b.classList.toggle('dry', s.mana > mana);
      const k = b.querySelector('.mark'), w = target && !target.st.enigma ? (target.d.weak.includes(s.element) ? 1 : target.d.resists.includes(s.element) || target.d.gift === s.element ? -1 : 0) : 0;
      words(k, w > 0 ? '▲' : w < 0 ? '▼' : ''); k.classList.toggle('no', w < 0);
    });
    if (hero.veil) { const w = F(16), b = $('veil'); words(b, hidden ? `Hidden: ${Math.ceil(F(15))}` : w > 0 ? `Hide: ${Math.ceil(w)}` : 'Hide'); b.style.opacity = !hidden && w > 0 ? .5 : 1; b.classList.toggle('on', hidden); }
    if (hero.power) { const on = F(21) > 0, w = F(22), b = $('power'), [say, now] = POWER[hero.power.effect]; words(b, on ? `${now}: ${Math.ceil(F(21))}` : w > 0 ? `${say}: ${Math.ceil(w)}` : say); b.style.opacity = !on && w > 0 ? .5 : 1; b.classList.toggle('on', on); }
    if (hero.time) { const w = F(12); words($('time'), w > 0 ? `Time: ${Math.ceil(w)}` : 'Turn back time'); $('time').style.opacity = w > 0 ? .5 : 1; }
    const hunted = foes.some(f => f.hunt && !f.dead), study = lesson && !lesson.on && !R.knows(lesson.foe.id) || hunted && (foes.some(f => f.hunt && !f.dead && f.st.enigma) || !hero.known.length);
    $('bookb').classList.toggle('call', study && !reeling || (!hero.known.length && !hunted));
    $('lock').classList.toggle('on', aim); show('riding', !!hero.mount && RIDE.has(here) && !below() && !aboard()); words($('riding'), steed ? 'Climb down' : 'Ride'); words($('jump'), steed?.m.flies || wings ? 'Up' : 'Jump'); words($('roll'), steed?.fly || wings && me.up > .1 ? 'Down' : 'Roll');
    show('foe', !!target); const near_ = foes.some(f => !f.dead && hypot(f.x - me.x, f.z - me.z) < 40), dot = near_ || aim ? sighted || (quiz?.copies && pointed()) ? 'on' : 'off' : ''; if (dot !== dotted) { dotted = dot; $('cross').hidden = !dot; $('cross').className = dot; }
    if (target) {
      const key = target.h + ':' + target.st.enigma + target.st.shield; words($('foe').firstElementChild, target.d.name); bar('foe', target.hp / target.d.health);
      if (key !== foeShown) {
        foeShown = key; const tag = e => { const s = el('span', {className: 'el', textContent: e}); s.style.setProperty('--c', color(e)); return s; };
        const parts = target.st.enigma ? ['An enigma. Solve one exercise to understand it.'] : [...(target.d.weak.length ? ['Weak to', ...target.d.weak.map(tag)] : ['No weakness.']), 'Resists', ...[...target.d.resists, ...(target.d.gift ? [target.d.gift] : [])].map(tag)];
        if (target.st.shield) parts.push(`Shield: only a ${target.d.shield} spell breaks it`);
        $('foe').lastElementChild.replaceChildren(...parts.map(p => typeof p === 'string' ? el('span', {textContent: p}) : p));
      }
    }
  }

  // ================================================================ creatures
  /** From the sentence until the river lets the hero out it is night, and João's buyers walk the trail with lanterns. */
  const nightNow = () => !!R.flag('exile') && !R.flag('passage');
  const lamp = () => { const g = new T.Group(), box_ = new T.Mesh(new T.BoxGeometry(.2, .26, .2), new T.MeshBasicMaterial({color: '#ffd98a', fog: false})), s = new T.Sprite(new T.SpriteMaterial({map: Art.dotTex, color: '#ffa94a', transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending, fog: false})); s.scale.setScalar(3.2); g.add(box_, s); g.position.set(-.42, .75, -.35); return g; };
  function summon(id, x, z) {
    const h = R.spawn(id, Math.floor(Math.random() * 1e9)); if (!h) return null;
    const d = R.foe(h), body = Art.creature(d), y = ground(x, z);
    scene.add(body.root); if (body.loose) scene.add(body.loose);
    const mark = el('div', {className: 'm'}, el('em'), el('div', {className: 'bar'}, el('i')), el('span')); mark.hidden = true; $('marks').append(mark);
    const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({color: '#ff3a24', transparent: true, depthWrite: false, side: T.DoubleSide})); ring.rotation.x = -PI / 2; ring.visible = false; scene.add(ring);
    if (here === 'trail' && id === 'vampire_thrall') body.root.add(lamp());
    const f = {h, d, body, mark, ring, x, z, y, yaw: range(0, 6), home: [x, z], goal: [x, z], think: 0, wind: 0, wait: 1, hunt: false, kx: 0, kz: 0, hp: d.health, st: {scale: 1}, dead: 0, speed: 0};
    foes.push(f); return f;
  }
  function vanish(f) { scene.remove(f.body.root); if (f.body.loose) scene.remove(f.body.loose); scene.remove(f.ring); f.mark.remove(); }
  function clearFoes() { stopClass(); me.held = null; for (const f of foes) { if (!f.dead) R.remove(f.h); vanish(f); } foes = []; target = null; for (const s of shots) scene.remove(s.mesh); shots = []; past.clear(); clearBlasts(); endQuiz(); land.storm?.(false); if (bout) { bout.light(false); bout = null; } }
  function populate() {
    const wild = land.wild; let pool = wild ? R.roaming(here) : []; if (!pool.length || calling || below() || foes.some(f => f.d.boss)) return;
    if (here === 'trail' && nightNow()) pool = pool.flatMap(id => ['vampire_thrall', id]);
    for (let i = alive().length, tries = 0; i < (escorting() ? 3 : wild.count) && tries < 80; tries++) {
      const [x, z] = wild.spot(); if (hypot(x - me.x, z - me.z) < 27 || foes.some(f => hypot(f.x - x, f.z - z) < (wild.count > 8 ? 8 : 5))) continue;
      if (summon(pool[i % pool.length], x, z)) i++;
    }
  }
  const spot = f => f.body.path?.length ? [[f.x, f.z], ...f.body.path.map(c => [c.x, c.z])] : [[f.x, f.z]];
  /** Gap between the whole body and a segment on the ground. */
  function gap(f, ax, az, bx, bz) { if (f.under) return 99; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let best = 1e9; for (const [x, z] of spot(f)) { const k = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0; best = min(best, hypot(x - ax - dx * k, z - az - dz * k)); } return best - f.body.radius; }

  function stepFoe(f, dt) {
    R.foeTick(f.h, dt);
    const s = f.st = {shield: F(1) > 0, enigma: F(2) > 0, staggered: F(3) > 0, stunned: F(4) > 0, dizzy: F(5) > 0, afraid: F(6) > 0, panic: F(7) > 0, chilled: F(8) > 0, burning: F(9) > 0, exposed: F(10) > 0, drained: F(11) > 0, scale: F(12)};
    f.hp = F(0);
    if (f.d.id === 'titanboa' && dive(f, dt)) return; if (f.d.id === 'harrowgate' && papers(f, dt)) return; if (f.d.id === 'gu_yanshi') examine(f, dt); if (f.d.id === 'kuroda_genzo') sketch(f, dt); if (f.d.id === 'delorme') survey(f, dt); if (f.d.id === 'von_stahl') trace(f, dt); if (f.d.id === 'yinglong' && soar(f, dt)) return; if (f.d.id === 'orochi' && valleys(f, dt)) return; if (f.d.id === 'apep' && swallow(f, dt)) return; if (f.d.id === 'dragon_harz' && exhale(f, dt)) return; if (f.d.id === 'thorne' && averages(f, dt)) return; if (f.d.id === 'hessian' && hollow(f, dt)) return; if (f.d.id === 'bida' && roundel(f, dt)) return; if (f.d.id === 'medusa' && stare(f, dt)) return; if (f.d.id === 'zmey_gorynych' && alight(f, dt)) return; if (['tiamat', 'kraken', 'leviathan'].includes(f.d.id) && wellUp(f, dt)) return; if (f.d.id === 'storm_dragon' && alight(f, dt)) return; if (STRIKES[f.d.id]) strikes(f, dt); if (RIDDLES[f.d.id] && riddle(f, dt)) return; if (ENGINES[f.d.id]) shutters(f, dt);
    const who = quarry(f, dt), hide = hidden && who === me, dx = who.x - f.x, dz = who.z - f.z, dist = hypot(dx, dz) || .01, clear = !land.sees || land.sees(f, who), fast = f.d.speed / 100 * s.scale;
    let mx = 0, mz = 0, k = 1;
    const face = to => { f.yaw += turn(f.yaw, to) * min(1, dt * 8); }, home = atan2(-dx, -dz);
    if (me.down) { f.hunt = false; f.wind = 0; }
    else if (s.staggered || s.stunned) f.wind = 0;
    else {
      if (hide) { if (f.d.speed && dist < f.body.radius + .7 && !s.afraid && !(f.daze > 0)) bumped(f); else if (!f.d.boss && !f.pupil) f.hunt = false; }
      if (!f.hunt && !hide && dist < 18 && clear) { f.hunt = true; f.wait = .8; if (!warned[f.d.id]) { warned[f.d.id] = 1; note(`${f.d.name}. ${f.d.lore}`, 6); } }
      if (f.hunt && dist > 45) f.hunt = false; if (f.pupil || f.d.boss) f.hunt = true;
      if (s.afraid) { f.wind = 0; const a = atan2(-dx, -dz) + (s.panic ? .9 * sin(clock * 4 + f.h) : 0); mx = sin(a); mz = cos(a); }
      else if (f.daze > 0 && !(f.hunt && !hide)) { f.daze -= dt; f.yaw += dt * 5 * sin(clock * 7 + f.h); }
      else if (!f.hunt) { if (f.lost > 0) f.lost -= dt; f.think -= dt; if (f.think <= 0) { f.think = range(2, 5); f.goal = [f.home[0] + range(-6, 6), f.home[1] + range(-6, 6)]; } const gx = f.goal[0] - f.x, gz = f.goal[1] - f.z, l = hypot(gx, gz); if (l > 1) { mx = gx / l; mz = gz / l; k = f.lost > 0 ? .6 : .3; } }
      else if (hide) { f.wind = 0; f.wait = max(f.wait, .8); const [gx, gz] = f.last || f.home, l = hypot(gx - f.x, gz - f.z); if (l > 2 + f.body.radius) { mx = (gx - f.x) / l; mz = (gz - f.z) / l; k = .4; } else f.yaw += dt * 1.6 * sin(clock * .9 + f.h); }
      else {
        f.wait -= dt;
        const reach = f.d.range / 100 + f.body.radius;
        if (f.wind > 0) { face(home); f.wind -= dt; if (f.wind <= 0) { f.wind = 0; strike(f); f.wait = f.d.cooldown * range(.8, 1.2); } }
        else {
          if (dist > reach * .9 || !clear) { const [tx, tz] = clear ? [who.x, who.z] : land.way(f, who), a = atan2(tx - f.x, tz - f.z) + (s.dizzy ? 1.2 * sin(clock * 2.5) : 0); mx = sin(a); mz = cos(a); }
          else if (f.d.range > 400 && dist < reach * .35) { mx = -dx / dist; mz = -dz / dist; k = .6; }
          else face(home);
          if (dist <= reach && clear && f.wait <= 0) f.wind = f.d.windup;
        }
      }
    }
    f.kx *= Math.exp(-dt * 4); f.kz *= Math.exp(-dt * 4);
    f.x += (mx * fast * k + f.kx) * dt; f.z += (mz * fast * k + f.kz) * dt; f.speed = hypot(mx, mz) * fast * k;
    if (f.speed > .2) face(atan2(-mx, -mz));
    for (const o of foes) if (o !== f && !o.dead) { const ox = f.x - o.x, oz = f.z - o.z, l = hypot(ox, oz), need = f.body.radius + o.body.radius; if (l < need && l > .001) { f.x += ox / l * (need - l) * .5; f.z += oz / l * (need - l) * .5; } }
    if (dist < f.body.radius + .4 && !(hide && f.daze > 0)) { f.x -= dx / dist * (f.body.radius + .4 - dist); f.z -= dz / dist * (f.body.radius + .4 - dist); }
    keepIn(f, f.body.radius * .7); if (f.pupil || bout && f.d.boss) circle(f, f.body.radius * .7); if (!f.d.speed) { [f.x, f.z] = f.home; f.kx = f.kz = 0; f.yaw = PI / 2; }
    f.y = ground(f.x, f.z);
  }
  /**
   * The Titanboa goes under twice, when a third and when two thirds of her strength are gone. The ground shows where she is
   * coming up again: get out of the ring, then use the moment she needs to look around.
   */
  function dive(f, dt) {
    const foam = (x, z, n, up = 3) => spark(x, max(.1, ground(x, z)), z, '#e6f4f2', n, up, .7, 6);
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .55); f.sink = 6 * f.rise * f.rise; foam(f.x + range(-2, 2), f.z + range(-2, 2), 3, 4); me.bumped = .1; if (!f.rise) f.sink = 0; return true; }
    f.dives ??= 0; const u = f.under;
    if (!u) { if (f.dives < 2 && f.hp > 0 && f.hp < f.d.health * (f.dives ? .34 : .67) && !f.st.staggered && !f.st.stunned) { f.dives++; f.wind = 0; f.under = {t: 0, x: f.x, z: f.z}; note('She goes under. Watch the ground!', 2.6); play('thunder', .35); if (target === f) target = null; } return !!f.under; }
    u.t += dt; f.wind = 0; f.speed = 0;
    if (u.t < 1.1) { f.sink = 7 * (u.t / 1.1) ** 2; foam(f.x + range(-1.5, 1.5), f.z + range(-1.5, 1.5), 3); }
    else if (u.t < 3.4) { f.sink = 60; const dx = me.x - u.x, dz = me.z - u.z, l = hypot(dx, dz) || 1, v = min(l, 7.5 * dt); u.x += dx / l * v; u.z += dz / l * v; const o = {x: u.x, z: u.z, d: f.d}; land.keep(o); u.x = o.x; u.z = o.z; foam(u.x + range(-.8, .8), u.z + range(-.8, .8), 2, 1.6); me.bumped = max(me.bumped, .05); }
    else if (u.t < 4.5) { f.x = u.x; f.z = u.z; f.y = ground(u.x, u.z); foam(u.x + range(-2.6, 2.6), u.z + range(-2.6, 2.6), 3, 2.4); me.bumped = .1; f.telling = (u.t - 3.4) / 1.1; }
    else {
      f.under = null; f.telling = 0; f.sink = 0; f.rise = 0; f.wait = 2.2; f.yaw = atan2(f.x - me.x, f.z - me.z); f.body.jump(); f.kx = f.kz = 0; flash(f.x, f.y + 1, f.z, 4.4, '#dff2ee', .6); foam(f.x, f.z, 40, 7); play('thunder', .7);
      if (hypot(me.x - f.x, me.z - f.z) < DEEP && me.up < 1.1) blow(f, R.foeDamage(f.h)); return true;
    }
    return true;
  }
  /** Harrowgate keeps out of reach: at each third of his strength he is gone in a cloud of papers, and comes back on the other side with a volley ready. */
  function papers(f, dt) {
    const puff = () => { spark(f.x, f.y + 1.2, f.z, '#fff6da', 34, 4.5, 1.1, 5); flash(f.x, f.y + 1, f.z, 2, '#fff1c4', .5); }, u = f.under;
    if (u) {
      u.t += dt; f.speed = 0; if (u.t < 2.4) { const a = u.t * 5, h = bout || land.lawn; spark(h.x + cos(a) * 6, f.y + 1.5 + sin(a * 2), h.z + sin(a) * 6, '#fff6da', 3, 1.5, .9, 3); return true; }
      const h = bout || land.lawn, dx = h.x - me.x, dz = h.z - me.z, l = hypot(dx, dz), a = (l > .5 ? atan2(dz, dx) : range(0, 6)) + range(-.6, .6); f.under = null; f.sink = 0; f.x = h.x + cos(a) * 7.5; f.z = h.z + sin(a) * 7.5; f.y = ground(f.x, f.z); f.yaw = atan2(f.x - me.x, f.z - me.z); f.wait = 1.4; puff(); play('page', .7);
      volley(f, 5, .22, '#fff1c4'); return true;
    }
    f.gone ??= 0; if (f.gone > 1 || f.hp <= 0 || f.hp > f.d.health * (f.gone ? .34 : .67)) return false;
    f.gone++; puff(); play('page', .7); note(pick(['“I have a lecture elsewhere.”', '“That page is missing, too.”', '“See volume thirty, appendix B.”']), 2.4); f.wind = 0; f.kx = f.kz = 0; f.under = {t: 0}; f.sink = 60; if (target === f) target = null; return true;
  }
  /** Several of a foe's shots at once, spread around the hero. */
  function volley(f, n, apart, col) {
    const l = hypot(me.x - f.x, me.z - f.z) || 1, damage = Math.round(R.foeDamage(f.h) * .8);
    for (let i = 0; i < n; i++) { const a = atan2(me.x - f.x, me.z - f.z) + (i - (n - 1) / 2) * apart; shoot({hostile: f, damage, x: f.x + sin(a) * .8, y: f.y + 1.3, z: f.z + cos(a) * .8, vx: sin(a) * 13, vy: (me.y + 1 - f.y - 1.3) / l * 13, vz: cos(a) * 13, color: col, size: .3}); }
  }
  /** What he has seen twice he has copied down, and he publishes it at once. */
  function copy(f, name, col) {
    if (f.dead || !name) return; if (f.noted !== name) { f.noted = name; return; } f.noted = '';
    note(`He has copied ${name} down, and publishes it under his own name!`, 3); play('page', .7); spark(f.x, f.y + 1.6, f.z, '#fff6da', 16, 2.5, .8, 5);
    volley(f, 3, .16, col);
  }

  // ---------------------------------------------------------------- the engine sums 1 - 1/3 + 1/5 - 1/7 ... and each partial sum falls on the floor: too far, too short, too far, and always closer to where the hero stood
  let blasts = []; const WIDE = 2.3, TERMS = ['1', '− 1/3', '+ 1/5', '− 1/7', '+ 1/9', '− 1/11', '+ 1/13'];
  function clearBlasts() { clearRings(); land.patch?.(null); if (census_) { census_ = null; land.cards?.(null, 0); } if (organ_) { organ_ = null; land.sound?.([], 0); } heads = []; for (const b of blasts) scene.remove(b.ring); blasts = []; for (const b of beads) if (b.mesh) scene.remove(b.mesh); beads = []; tally = null; land.lanes?.(null); for (const b of beams) for (const m of b.lines) scene.remove(m); beams = []; }
  function mark(f, x, z, left, damage, term = '') { const sky = !term, ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({color: sky ? '#cfd8ff' : '#ffb02e', transparent: true, depthWrite: false, side: T.DoubleSide, fog: false})); ring.rotation.x = -PI / 2; ring.position.set(x, max(ground(x, z), land.water ?? -9) + .1 + blasts.length * .004, z); ring.visible = false; scene.add(ring); blasts.push({f, ring, x, z, left, damage, term, sky}); }
  function series(f) {
    const third = f.hp > f.d.health * .67 ? 0 : f.hp > f.d.health * .34 ? 1 : 2, n = 5 + third, gap_ = [.42, .36, .3][third], tx = me.x, tz = me.z, damage = Math.round(R.foeDamage(f.h) * .5); let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += (i % 2 ? -4 : 4) / PI / (2 * i + 1); const o = {x: f.x + (tx - f.x) * sum, z: f.z + (tz - f.z) * sum, d: f.d}; land.keep(o);
      mark(f, o.x, o.z, .95 + i * gap_, damage, TERMS[i]);
    }
    if (!warned.series) { warned.series = 1; note('It sums the series: too far, too short, too far, and always closer to where you stood. Do not stay there!', 5); }
  }
  // ---------------------------------------------------------------- the abacus shows a number, and every rod rolls as many beads down its lane as its digit says
  let beads = [], beadHit = 0, tally = null;
  function count(f) {
    const third = f.hp > f.d.health * .67 ? 0 : f.hp > f.d.health * .34 ? 1 : 2, lanes = land.LANES, mine = lanes.reduce((b, z, i) => abs(z - me.z) < abs(lanes[b] - me.z) ? i : b, 0), n = [3, 2, 1][third], zero = new Set();
    const close = lanes.map((_, i) => i).filter(i => i !== mine && abs(i - mine) < 4); while (zero.size < n) zero.add(zero.size ? Math.floor(Math.random() * lanes.length) : pick(close)); if (third === 2 && zero.has(mine)) zero.delete(mine);
    const digits = lanes.map((_, i) => zero.has(i) ? 0 : 1 + Math.floor(Math.random() * 9)), damage = Math.round(R.foeDamage(f.h) * .55), wait = [2.3, 2.1, 2][third]; f.body.show(digits); land.lanes(digits, wait); tally = {digits, left: wait + 1.6}; play('page', .5);
    lanes.forEach((z, i) => { for (let k = 0; k < digits[i]; k++) beads.push({f, z, x: f.x - 2.2, wait: wait + k * .17 + i * .03, damage}); });
    if (!warned.count) { warned.count = 1; note(`It counts: ${digits.join(' ')}. Stand in a lane with a zero!`, 4.4); }
  }
  const beadMesh = () => { const m = new T.Mesh(China.BEAD, China.beadSkin()); m.rotation.order = 'ZXY'; return m; };
  function stepBeads(dt) {
    beadHit = max(0, beadHit - dt); if (tally && (tally.left -= dt) <= 0) tally = null; if (!beads.length) return;
    for (const b of beads) {
      if (b.f.dead) { b.gone = true; continue; } if ((b.wait -= dt) > 0) continue; if (!b.mesh) { b.mesh = beadMesh(); scene.add(b.mesh); play('hit', .07); }
      b.x -= 17 * dt; b.mesh.position.set(b.x, .82, b.z); b.mesh.rotation.z += dt * 20; if (b.x < land.ROOM.x0 + 1) b.gone = true;
      if (!beadHit && abs(b.x - me.x) < 1 && abs(b.z - me.z) < 1.15 && me.up < 1.1) { blow(b.f, b.damage); beadHit = .45; }
    }
    for (const b of beads) if (b.gone && b.mesh) scene.remove(b.mesh); beads = beads.filter(b => !b.gone);
  }
  const ENGINES = {
    machine_india: {work: f => series(f), every: 3, lasts: 6.4, shut: 'Iron shutters slam shut. Nothing gets through. Keep moving until they open!', open: 'The shutters open. Now!'},
    machine_china: {work: f => count(f), every: 3.5, lasts: 7.6, shut: 'The frame locks. Nothing gets through while it counts. Read the number, and find the zero!', open: 'The frame opens. Now!'},
    machine_japan: {work: f => shine(f), every: 2.1, lasts: 7.4, shut: 'The doors close. Nothing gets through while it shines. Look where the light will bounce!', open: 'The doors open. Now!'},
    machine_egypt: {work: f => noon(f), every: 3.5, lasts: 10.6, shut: 'Granite closes over its heart, and the lamp begins to move. Stand in the shadow of a pillar!', open: 'The granite opens. Now!'},
    machine_europe: {work: f => pipes(f), every: 3.7, lasts: 11, shut: 'Shutters close over the wheels, and the organ begins. Every note is silent somewhere. Stand on a mark where nothing sounds!', open: 'The shutters open. Now!'},
    machine_usa: {work: f => census(f), every: 5.6, lasts: 16, shut: 'Shutters close over the dials, and it begins to call people. Stand on a square that it has not called!', open: 'The shutters open. Now!'},
    machine_africa: {work: f => reckon(f), every: 6, lasts: 17, shut: 'Boards close over the glass, and it begins to reckon. Sand falls everywhere, except on the right power of ten!', open: 'The boards open. Now!'},
    machine_greece: {work: f => reckon(f), every: 7, lasts: 20, shut: 'Bronze doors close, and the wheels begin to turn. Lightning strikes every sign on the dial, except the one where the hand will stop!', open: 'The doors open. Now!'},
    machine_russia: {work: f => wander(f), every: 9.4, lasts: 27.4, shut: 'Ice closes over the wheel, and a light begins to walk from stone to stone. Stand where it cannot be!', open: 'The ice breaks open. Now!'},
    machine_mesopotamia: {work: f => grind(f), every: 9.4, lasts: 27.4, shut: 'Bronze doors close, and numbers come up on the tiles. Fire comes up under every number that does not fit!', open: 'The doors open. Now!'},
    machine_rio: {work: f => everything(f), every: 3.4, lasts: 14, shut: 'Iron closes over the dark, and the others begin to work: the engine, the abacus, the organ. You know them all!', open: 'The iron opens. Now!'}};

  // ---------------------------------------------------------------- Gu Yanshi examines: he calls a remainder, and every stone whose number does not leave it breaks
  const LEFT = ['nothing', 'one', 'two', 'three']; let quiz = null;
  function endQuiz() { if (!quiz) return; quiz.mark?.remove(); land.ask?.(null); quiz = null; $('sand').hidden = true; sayGoal(); }
  function examine(f, dt) {
    f.next = (f.next ?? 4.5) - dt;
    if (!quiz) {
      const third = f.hp > f.d.health * .67 ? 0 : f.hp > f.d.health * .34 ? 1 : 2; if (!bout || (third === (f.third ?? 0) && (f.next > 0 || f.st.staggered || f.st.stunned))) return; f.third = third; const own = land.stone(me.x, me.z), rules = third === 0 ? [3] : third === 1 ? [4] : [3, 4]; let left; // where the hero stands now is never an answer
      for (let i = 0; i < 40; i++) { left = rules.map(m => Math.floor(Math.random() * m)); if (!own || rules.some((m, k) => own % m !== left[k])) break; }
      const good = n => n > 0 && rules.every((m, k) => n % m === left[k]), by = m => m === 3 ? 'threes' : 'fours'; quiz = {f, good, rules, left, t: [6, 5.6, 7.4][third], said: rules.map((m, k) => `By ${by(m)}, ${LEFT[left[k]]} ${left[k] === 1 || !left[k] ? 'is' : 'are'} left over`).join('. ')};
      f.wind = 0; land.ask(n => n); play('page', .7); toll(.2); note(`“${quiz.said}.” Stand on such a number!`, quiz.t); sayGoal(); return;
    }
    f.wait = max(f.wait, 1); f.wind = 0; const was = quiz.t; quiz.t -= dt; if (quiz.t < 1.25) land.ask(quiz.good, 1 - max(0, quiz.t) / 1.25); if (was >= 1.25 && quiz.t < 1.25) play('thunder', .2);
    if (quiz.t <= 0) {
      const n = land.stone(me.x, me.z), ok = quiz.good(n), h = bout; me.bumped = .25; play('thunder', .5); for (let i = 1; i <= 12; i++) if (!quiz.good(i)) { const [x, z] = land.stoneAt(i); spark(x, h ? ground(x, z) + .2 : 1, z, '#c98a4a', 12, 5, .8, 9); flash(x, ground(x, z) + .3, z, 1.4, '#e0783a', .4); }
      if (ok) { floater(me.x, me.y + 2.4, me.z, quiz.rules.map((m, k) => `${n} = ${(n - quiz.left[k]) / m} × ${m}${quiz.left[k] ? ' + ' + quiz.left[k] : ''}`).join(',  '), '#9dffb8', .95); play('solved', .35); if (quiz.rules.length > 1) { note('“That was the only answer.” For a moment he forgets to defend himself.', 3); f.wait = 3.4; } } else if (me.up < 1.1) blow(f, Math.round(R.foeDamage(f.h) * 1.1));
      f.next = [8, 7.5, 7][quiz.rules.length > 1 ? 2 : quiz.rules[0] - 3]; endQuiz();
    }
  }

  // ---------------------------------------------------------------- Kuroda draws a problem from a tablet on the sand, and only the place that answers it is left alone
  const DRAWN = [
    () => { const [a, b] = pick([[5, 3], [4, 3], [5, 2], [4, 2]]), k = 1.15; return {circles: [[-b * k, 0, a * k], [a * k, 0, b * k]], labels: [[String(a), -b * k, 0], [String(b), a * k, 0]], answer: [(a - b) * k, 0], safe: 1.9, said: 'Two circles touch. Stand where they touch', shown: `from one middle to the other: ${a} + ${b} = ${a + b}`}; },
    () => { const s = 3.1; return {circles: [], corners: [[-2 * s, -1.5 * s], [2 * s, -1.5 * s], [-2 * s, 1.5 * s]], labels: [['4', 0, -1.78 * s], ['3', -2.26 * s, 0], ['5', .2 * s, .28 * s]], answer: [-s, -.5 * s], safe: 2, said: 'The sides are 3, 4 and 5. Stand in the middle of the circle that just fits inside', shown: 'the circle inside: (3 + 4 − 5) / 2 = 1'}; },
    () => { const k = .82, c = [[0, 0, 2], [8, 0, 6], [0, 6, 4]], r = 12 / 23, x = 2 - r / 2, y = 2 - r / 3, o = [8, 6]; // sizes 2, 4 and 6: their middles are 6, 8 and 10 apart
      return {circles: c.map(([X, Y, R]) => [(X - o[0]) * k, (Y - o[1]) * k, R * k]), labels: c.map(([X, Y, R]) => [String(R), (X - o[0]) * k, (Y - o[1]) * k]), answer: [(x - o[0]) * k, (y - o[1]) * k], safe: 1.7, said: 'Three circles touch. A small one between them touches all three. Stand on it', shown: 'its size is 12/23: smaller than all of them'}; }];
  /** The same drawing from above, turned the way the hero is looking: up is ahead. */
  function plan(q) {
    const c = $('sand'), g = c.getContext('2d'), S = 14.6, turn = (x, z) => { const a = cam.yaw; return [160 + (x * cos(a) - z * sin(a)) * S, 160 + (x * sin(a) + z * cos(a)) * S]; }, round = (x, z, r) => { g.beginPath(); g.arc(...turn(x, z), r, 0, 7); };
    c.hidden = false; g.clearRect(0, 0, 320, 320); g.fillStyle = '#f4e8d2'; round(0, 0, 158); g.fill(); g.strokeStyle = '#1f41b4'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#c9d6f6'; g.lineWidth = 5; g.lineJoin = 'round';
    for (const [x, z, r] of q.circles) { round(x, z, r * S); g.fill(); g.stroke(); } if (q.corners) { g.beginPath(); for (const p of q.corners) g.lineTo(...turn(...p)); g.closePath(); g.fill(); g.stroke(); }
    g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b8261a'; for (const [t, x, z] of q.labels) g.fillText(t, ...turn(x, z));
    const [x, y] = turn(me.x - bout.x, me.z - bout.z); g.fillStyle = '#7a2fc0'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 12, y + 11); g.lineTo(x - 12, y + 11); g.closePath(); g.stroke(); g.fill();
  }
  function sketch(f, dt) {
    f.next = (f.next ?? 7.5) - dt; const h = bout, times = f.drawn ?? 0;
    if (!quiz) {
      const due = times < 3 && f.hp < f.d.health * [2, .7, .4][times]; if (!h || !(due || (f.next <= 0 && !f.st.staggered && !f.st.stunned))) return;
      let q; for (let i = 0; i < 40; i++) { // turned and mirrored at random, and never with the answer where the hero already stands
        q = DRAWN[times < 3 ? times : Math.floor(Math.random() * 3)](); const a = range(0, 2 * PI), flip = Math.random() < .5 ? -1 : 1, at = (x, z) => [cos(a) * x - sin(a) * z * flip, sin(a) * x + cos(a) * z * flip]; q.circles = q.circles.map(([x, z, r]) => [...at(x, z), r]); q.corners &&= q.corners.map(p => at(...p)); q.labels = q.labels.map(([t, x, z]) => [t, ...at(x, z)]); q.answer = at(...q.answer);
        const d = hypot(h.x + q.answer[0] - me.x, h.z + q.answer[1] - me.z); if (d > 3.6 && d < 13) break; }
      f.drawn = times + 1; quiz = {f, drawn: q, at: [h.x + q.answer[0], h.z + q.answer[1]], t: 7.4, said: q.said}; f.wind = 0; land.ask(q); play('page', .7); toll(.2); note(`“${q.said}.”`, quiz.t); sayGoal(); return;
    }
    const q = quiz.drawn; plan(q); if (quiz.t > 1.45 && hypot(me.x - quiz.at[0], me.z - quiz.at[1]) < q.safe * .8 && (quiz.stay = (quiz.stay || 0) + dt) > .8) quiz.t = 1.45; const was = quiz.t; f.shut = max(.01, quiz.t); f.wait = max(f.wait, 1); f.wind = 0; quiz.t -= dt; if (quiz.t < 1.4) land.ask(q, 1 - max(0, quiz.t) / 1.4); if (was >= 1.4 && quiz.t < 1.4) play('thunder', .2);
    if (quiz.t <= 0) {
      const [x, z] = quiz.at, ok = hypot(me.x - x, me.z - z) < q.safe + .25; me.bumped = .25; play('thunder', .5); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2.6 * sqrt_(i), X = h.x + cos(a) * r, Z = h.z + sin(a) * r; if (hypot(X - x, Z - z) > q.safe + .6) { spark(X, ground(X, Z) + .2, Z, '#c9a27a', 8, 6, .8, 9); flash(X, ground(X, Z) + .4, Z, 1.6, '#7fe0b8', .4); } }
      if (ok) { floater(me.x, me.y + 2.4, me.z, q.shown, '#9dffb8', .85); play('solved', .35); if (q.circles.length === 3) { note('He looks at the small circle for a long time, and forgets to defend himself.', 3); f.wait = 3.4; } } else if (me.up < 1.1) blow(f, Math.round(R.foeDamage(f.h) * 1.1));
      f.shut = 0; f.next = 7.5; endQuiz();
    }
  }
  const sqrt_ = Math.sqrt;

  // ---------------------------------------------------------------- the mirror never aims at the hero, only at one of the hero's reflections: the light bounces off the bronze walls, and leaves at the angle at which it came
  let beams = [], burned = 0; const LIGHT = .5;
  function reflect(f, n, side, wait) {
    const W = land.MIRROR, x0 = f.x - 2.4, z0 = f.z, tz = n === 1 ? side * 2 * W - me.z : side * 4 * W + me.z, dx = me.x - x0, dz = tz - z0, l = hypot(dx, dz) || 1; let x = x0, z = z0, vx = dx / l, vz = dz / l; const path = [[x, z]];
    for (let i = 0; i < 7 && x > land.ROOM.x0 && x < land.ROOM.x1; i++) { const toWall = ((vz > 0 ? W : -W) - z) / (vz || 1e-6), toEnd = ((vx > 0 ? land.ROOM.x1 : land.ROOM.x0) - x) / (vx || 1e-6), t = min(toWall, toEnd); x += vx * t; z += vz * t; path.push([x, z]); if (toEnd <= toWall) break; vz = -vz; }
    const lines = path.slice(1).map(([X, Z], i) => { const [a, b] = path[i], m = new T.Mesh(pipe, new T.MeshBasicMaterial({color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending})), L = hypot(X - a, Z - b); m.position.set((a + X) / 2, 1.05, (b + Z) / 2); m.rotation.order = 'YXZ'; m.rotation.set(PI / 2, atan2(X - a, Z - b), 0); m.userData.long = L; m.scale.set(.05, L, .05); scene.add(m); return m; });
    beams.push({f, path, lines, left: wait, damage: Math.round(R.foeDamage(f.h) * .6), degrees: Math.round(atan2(abs(dx), abs(dz)) * 180 / PI)});
  }
  function shine(f) {
    const third = f.hp > f.d.health * .67 ? 0 : f.hp > f.d.health * .34 ? 1 : 2, side = Math.random() < .5 ? -1 : 1, wait = [1.5, 1.4, 1.3][third]; reflect(f, 1, side, wait); if (third > 0) reflect(f, 1, -side, wait + .45); if (third > 1) reflect(f, 2, side, wait + .9); play('cast', .4);
    if (!warned.shine) { warned.shine = 1; note('It does not aim at you. It aims at your reflection! Step out of the line before the light comes.', 5); }
  }
  function stepBeams(dt) {
    burned = max(0, burned - dt); if (!beams.length) return;
    for (const b of beams) {
      const was = b.left; b.left -= dt; if (b.f.dead) b.left = -9; const on = b.left <= 0 && b.left > -LIGHT, k = clamp(1 - b.left / 1.3, 0, 1), w = on ? .17 : .045 + .03 * k; for (const m of b.lines) { m.scale.set(w, m.userData.long, w); m.material.opacity = on ? .95 : k > 0 ? .3 + .5 * k : 0; m.material.color.set(on ? '#fff6d8' : '#ffc04a'); }
      if (was > 0 && b.left <= 0 && b.left > -5) { play('hit', .35); b.path.slice(1, -1).forEach(([x, z], i) => { flash(x, 1.05, z, 1.3, '#ffe7a8', .4); if (!i) floater(x, 1.9, z - Math.sign(z) * .8, `${b.degrees}° in, ${b.degrees}° out`, '#ffe08a', .85); }); }
      if (on && !burned && me.up < 1.1) for (let i = 1; i < b.path.length; i++) { const [ax, az] = b.path[i - 1], [bx, bz] = b.path[i], X = bx - ax, Z = bz - az, t = clamp(((me.x - ax) * X + (me.z - az) * Z) / (X * X + Z * Z || 1), 0, 1); if (hypot(me.x - ax - X * t, me.z - az - Z * t) < .75) { burned = .5; blow(b.f, b.damage); break; } }
    }
    for (const b of beams) if (b.left <= -LIGHT) for (const m of b.lines) { scene.remove(m); m.material.dispose(); } beams = beams.filter(b => b.left > -LIGHT);
  }

  // ---------------------------------------------------------------- eight heads, and a barrel of sake for each of them
  function valleys(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .5); f.sink = 6 * f.rise * f.rise; spark(f.x + range(-3, 3), f.y + .3, f.z + range(-3, 3), '#a9b8ec', 4, 5, .7, 6); me.bumped = .12; if (!f.rise) { f.sink = 0; f.next = 2.5; note('Eight heads, and eight barrels. Let it strike where a barrel stands!', 5); } return true; }
    f.asleep ??= new Set(); if (f.dozing > 0) { f.wind = 0; f.wait = 1.5; if ((f.dozing -= dt) <= 0) { for (const i of f.asleep) f.body.sleep(i, false); f.asleep.clear(); note('It wakes up, with eight headaches.', 3); f.next = 2; } return true; }
    if (f.shut > 0) { f.wind = 0; f.wait = max(f.wait, .8); if ((f.shut -= dt) <= 0) note('The necks open again. Now!', 2.5); }
    else { f.knots ??= 0; if (f.knots < 2 && f.hp > 0 && f.hp < f.d.health * [.7, .38][f.knots]) { f.knots++; f.shut = 14; f.next = min(f.next, .6); play('thunder', .35); note('The necks close round its body like a wall. Stand at a full barrel, let a head strike, and step aside!', 5); } }
    f.next -= dt; if (f.next > 0 || (!(f.shut > 0) && (f.st.staggered || f.st.stunned)) || me.down) return false;
    const third = f.hp > f.d.health * .67 ? 0 : f.hp > f.d.health * .34 ? 1 : 2, awake = [...Array(8).keys()].filter(i => !f.asleep.has(i)), n = min(awake.length, [3, 4, 5][third]), from = Math.floor(Math.random() * awake.length), damage = Math.round(R.foeDamage(f.h) * .7);
    for (let i = 0; i < n; i++) heads.push({f, head: awake[(from + i * 3) % awake.length], left: .1 + i * .55, damage}); f.next = (f.shut > 0 ? 3.4 : [6.4, 6, 5.6][third]) + n * .3; return false;
  }
  // ---------------------------------------------------------------- Delorme asks for a place, and the only way to find it is the angle between his instruments, or how far away they are
  const TWO = (deg, half, back) => { const R = half / sin(deg * PI / 180), mid = -back + half / Math.tan(deg * PI / 180); return {eyes: [[-back, -half], [-back, half]], deg, off: deg === 90 ? 11 : 8, band: [mid, 0, R - 1, R + 1, deg]}; };
  const ASKS = [
    () => ({...TWO(90, 5.4, range(-1.5, 1.5)), said: 'Stand where the lines to my two instruments make a right angle', shown: 'a right angle, everywhere on the circle above the line'}),
    () => ({...TWO(60, 5, 3.2), said: 'Stand where the lines to my two instruments make an angle of 60°', shown: '60°, everywhere on the same arc'}),
    () => { const k = 2.1, u = range(-2, 2); return {eyes: [[u, -2.5 * k], [u, 2.5 * k], [u + 2.4 * k, -.7 * k]], band: [u, 0, 0, 1.25], said: 'Three instruments. Stand equally far from all three', shown: 'the corner is square, so it is the middle of the long side'}; }];
  /** What the instruments read when somebody stands at x, z in the yard: an angle, or three distances. */
  function reading(q, x, z) {
    if (!q.deg) { const d = q.eyes.map(([a, b]) => hypot(a - x, b - z)); return {text: d.map(v => v.toFixed(1)).join(' · '), ok: hypot(q.band[0] - x, q.band[1] - z) < q.band[3] + .1}; }
    const [[a, b], [c, d]] = q.eyes, v = Math.abs(turn(atan2(a - x, b - z), atan2(c - x, d - z))) * 180 / PI; return {text: Math.round(v) + '°', ok: abs(v - q.deg) <= q.off};
  }
  /** The yard from above, turned the way the hero is looking. */
  function overlook(q, read) {
    const c = $('sand'), g = c.getContext('2d'), S = 14.2, at = (x, z) => { const a = cam.yaw; return [160 + (x * cos(a) - z * sin(a)) * S, 160 + (x * sin(a) + z * cos(a)) * S]; }, [x, y] = at(me.x - bout.x, me.z - bout.z);
    c.hidden = false; g.clearRect(0, 0, 320, 320); g.fillStyle = '#f4e8d2'; g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); g.strokeStyle = '#1f41b4'; g.lineWidth = 4; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#e2602a'; for (const e of q.eyes) { g.beginPath(); g.moveTo(x, y); g.lineTo(...at(...e)); g.stroke(); }
    g.fillStyle = '#1f41b4'; for (const e of q.eyes) { g.beginPath(); g.arc(...at(...e), 11, 0, 7); g.fill(); } g.fillStyle = '#7a2fc0'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 12, y + 11); g.lineTo(x - 12, y + 11); g.closePath(); g.stroke(); g.fill();
    g.font = `bold ${q.deg ? 46 : 32}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = '#f4e8d2'; const low = y > 200 ? 52 : 268; g.strokeText(read.text, 160, low); g.fillStyle = read.ok ? '#1c7a41' : '#b8261a'; g.fillText(read.text, 160, low);
  }
  function survey(f, dt) {
    f.next = (f.next ?? 7.5) - dt; const h = bout, times = f.asked ?? 0;
    if (!quiz) {
      const due = times < 3 && f.hp < f.d.health * [2, .7, .4][times]; if (!h || !(due || (f.next <= 0 && !f.st.staggered && !f.st.stunned))) return;
      let q; for (let i = 0; i < 40; i++) { // turned at random, and never right where the hero already stands
        q = ASKS[times < 3 ? times : Math.floor(Math.random() * 3)](); const a = range(0, 2 * PI), at = ([x, z]) => [cos(a) * x - sin(a) * z, sin(a) * x + cos(a) * z], [bx, bz, r0, r1, deg] = q.band; q.eyes = q.eyes.map(at); q.band = [...at([bx, bz]), r0, r1, ...(deg === 60 ? [-a - PI * 2 / 3, PI * 4 / 3] : [])];
        const x = me.x - h.x, z = me.z - h.z, d = abs(hypot(x - q.band[0], z - q.band[1]) - (r0 + r1) / 2); if (!reading(q, x, z).ok && d > (q.deg ? 2.4 : 3.6)) break; }
      f.asked = times + 1; quiz = {f, asks: q, t: 7.8, said: q.said, mark: nameTag('')}; f.wind = 0; land.ask(q); play('page', .7); toll(.2); note(`“${q.said}.”`, quiz.t); sayGoal(); return;
    }
    const q = quiz.asks, read = reading(q, me.x - h.x, me.z - h.z), p = onScreen(me.x, me.y + 2.35, me.z); overlook(q, read); land.sight(me.x, me.y + 1.2, me.z, max(0, 1 - quiz.t / 1.4));
    quiz.mark.hidden = !p; if (p) { quiz.mark.firstChild.textContent = read.text; quiz.mark.firstChild.style.color = read.ok ? '#9dffb8' : '#ffe08a'; quiz.mark.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    quiz.stay = read.ok ? (quiz.stay || 0) + dt : 0; if (quiz.t > 1.45 && quiz.stay > .8) quiz.t = 1.45; const was = quiz.t; f.shut = max(.01, quiz.t); f.wait = max(f.wait, 1); f.wind = 0; quiz.t -= dt; if (quiz.t < 1.4) land.ask(q, 1 - max(0, quiz.t) / 1.4); if (was >= 1.4 && quiz.t < 1.4) play('thunder', .2);
    if (quiz.t <= 0) {
      me.bumped = .2; play('thunder', .4); for (const [x, z] of q.eyes) { const X = h.x + x, Z = h.z + z, y = ground(X, Z) + 1.6; flash(X, y, Z, 1.4, '#ffb46a', .4); if (!read.ok) tube(new T.Vector3(X, y, Z), new T.Vector3(me.x, me.y + 1.2, me.z), .09, '#ff8a3a', .35); }
      if (read.ok) { floater(me.x, me.y + 2.8, me.z, read.text, '#9dffb8', 1.1); play('solved', .35); note(q.deg ? `Right: ${q.shown}.` : `Right: ${q.shown}. He measures it again, and forgets to defend himself.`, 3); if (!q.deg) f.wait = 3.4; } else if (me.up < 1.1) blow(f, Math.round(R.foeDamage(f.h) * 1.1));
      f.shut = 0; f.next = 8; endQuiz();
    }
  }

  // ---------------------------------------------------------------- the lamp of the Obelisk Engine: it moves, it stops, it burns, and only the shadow of a pillar is safe
  let lamp_ = null;
  function noon(f) { const z = lamp_?.z ?? 0, y = lamp_?.y ?? 7.6, late = f.shuts > 1; let to; do { to = [range(-6, 6), range(late ? 4.6 : 5.4, 7.8)]; } while (abs(to[0] - z) < 3); lamp_ = {f, z, y, from: [z, y], to, t: 0, move: late ? 1.25 : 1.6, wait: late ? .95 : 1.15}; play('cast', .4); }
  function stepLamp(dt) {
    const l = lamp_; if (!l) return; const f = l.f, end = () => { lamp_ = null; land.lamp?.(0, 0, 0); }; if (f.dead || !below()) return end(); if (!(f.shut > 0) && l.done) return end(); if (l.done) return;
    l.t += dt; const k = clamp(l.t / l.move, 0, 1), e = k * k * (3 - 2 * k), full = l.move + l.wait; l.z = l.from[0] + (l.to[0] - l.from[0]) * e; l.y = l.from[1] + (l.to[1] - l.from[1]) * e; const near = clamp((l.t - l.move) / l.wait, 0, 1); f.body.sun(l.z, l.y, .15 + .6 * near); land.lamp(l.z, l.y, .75 + .25 * near); if (f.shut > 0) f.shut = max(f.shut, l.t < full ? .05 : 0);
    if (l.t < full) return; l.done = true; f.body.sun(l.z, l.y, 1); const c = land.cover(me.x, me.z, l.z, l.y); flash(land.LAMP - .4, l.y, l.z, 5, '#fff6d8', .5); flash(me.x, me.y + 1, me.z, c ? .8 : 2, '#fff2c0', .4); play('thunder', .45); me.bumped = .12;
    if (c) { floater(me.x, me.y + 2.3, me.z, c.L > 30 ? 'the lamp is lower than the pillar: shadow to the wall' : `${c.h.toFixed(1)} × ${c.d.toFixed(1)} / (${c.y.toFixed(1)} − ${c.h.toFixed(1)}) = ${c.L.toFixed(1)} of shadow`, '#9dffb8', .85); play('solved', .25); } else blow(f, Math.round(R.foeDamage(f.h) * .9));
  }

  // ---------------------------------------------------------------- von Stahl draws a figure: walk every line once and none of them twice, or say that nobody can
  function figureMap(q) {
    const c = $('sand'), g = c.getContext('2d'), S = 13.4, at = ([x, z]) => { const a = cam.yaw; return [160 + (x * cos(a) - z * sin(a)) * S, 160 + (x * sin(a) + z * cos(a)) * S]; }, F_ = q.figure, left = F_.at.map((_, i) => F_.lines.filter((l, k) => !q.walked[k] && l.includes(i)).length);
    c.hidden = false; g.clearRect(0, 0, 320, 320); g.fillStyle = '#f4e8d2'; g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); g.strokeStyle = '#1f41b4'; g.lineWidth = 4; g.stroke(); F_.lines.forEach((l, k) => { g.strokeStyle = q.walked[k] ? '#9fd0ae' : '#e2602a'; g.lineWidth = q.walked[k] ? 4 : 9; g.beginPath(); g.moveTo(...at(F_.at[l[0]])); g.lineTo(...at(F_.at[l[1]])); g.stroke(); });
    g.textAlign = 'center'; g.textBaseline = 'middle'; F_.at.forEach((p, i) => { const [x, y] = at(p); g.fillStyle = i === q.cur ? '#1c7a41' : '#1f41b4'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 28px Georgia, serif'; g.fillText(left[i], x, y + 2); }); { const [x, y] = at(land.NEVER); g.fillStyle = '#b8261a'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 8, y - 8); g.lineTo(x + 8, y + 8); g.moveTo(x + 8, y - 8); g.lineTo(x - 8, y + 8); g.stroke(); }
    const [x, y] = at([me.x - bout.x, me.z - bout.z]); g.fillStyle = '#7a2fc0'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 12, y + 11); g.lineTo(x - 12, y + 11); g.closePath(); g.stroke(); g.fill();
  }
  function trace(f, dt) {
    f.next = (f.next ?? 6) - dt; const h = bout, times = f.asked ?? 0;
    if (!quiz) {
      const due = times < 3 && f.hp < f.d.health * [2, .7, .4][times]; if (!h || !(due || (f.next <= 0 && !f.st.staggered && !f.st.stunned))) return;
      let i = times; if (times > 2) do { i = Math.floor(Math.random() * land.FIGURES.length); } while (i === f.last); f.last = i; const figure = land.FIGURES[i]; f.asked = times + 1;
      quiz = {f, figure, title: 'His figure:', walked: figure.lines.map(() => false), cur: -1, away: false, stay: 0, t: figure.time, mark: nameTag('')}; f.wind = 0; land.draw(figure, quiz.walked, -1); play('page', .7); toll(.2); note(times === 2 ? '“Walk every line once, and no line twice. If you can.”' : '“Walk every line once, and no line twice.” Begin on any stone.', 5); return;
    }
    const q = quiz, F_ = q.figure, x = me.x - h.x, z = me.z - h.z, said = `Walk every line once. ${Math.ceil(q.t)} seconds`, p = onScreen(me.x, me.y + 2.35, me.z), left = () => q.walked.filter(w => !w).length;
    const fail = (part, why) => { note(why, 4.5); play('thunder', .3); me.bumped = .15; flash(me.x, me.y + 1, me.z, 1.4, '#ff8a3a', .35); blow(f, Math.round(R.foeDamage(f.h) * part)); }, right = why => { f.shut = 0; f.next = 8; f.wait = 3.6; R.foeStagger(f.h, 3); play('solved', .45); note(why, 3.6); floater(f.x, f.y + 2.6, f.z, 'very good', '#ff6a5a', 1.2); for (const s of F_.at) flash(h.x + s[0], h.y ?? me.y + .5, h.z + s[1], 1.6, '#8ff0b4', .5); endQuiz(); };
    if (said !== q.said) { q.said = said; sayGoal(); } figureMap(q); q.mark.hidden = !p; if (p) { q.mark.firstChild.textContent = left() === 1 ? '1 line left' : left() + ' lines left'; q.mark.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    f.shut = max(.05, q.t); f.wait = max(f.wait, 1); f.wind = 0; q.t -= dt; const at = F_.at.findIndex(s => hypot(s[0] - x, s[1] - z) < 1.15);
    if (at < 0) q.away = false;
    else if (!q.away && at !== q.on && !me.down) {
      if (q.cur < 0) { q.cur = at; play('cast', .25); }
      else if (at !== q.cur) {
        const ways = F_.lines.map((l, k) => l.includes(at) && l.includes(q.cur) ? k : -1).filter(k => k >= 0), k = ways.find(k => !q.walked[k]);
        if (k === undefined) floater(me.x, me.y + 2.8, me.z, ways.length ? 'that line is used up' : 'no line leads here', '#ff9a8a', .9);
        else { q.walked[k] = true; q.cur = at; play('solved', .2); flash(me.x, me.y + .4, me.z, 1, '#8ff0b4', .3);
          if (!left()) { land.draw(F_, q.walked, at); return right(F_.at.some((_, i) => F_.lines.filter(l => l.includes(i)).length % 2) ? 'Every line once. You began on an odd stone and ended on the other one. There is no other way.' : 'Every line once. No stone is odd, so any of them would have done.'); }
          if (!F_.lines.some((l, j) => !q.walked[j] && l.includes(at))) { fail(.45, `Stuck! ${left() === 1 ? 'One line is' : left() + ' lines are'} left over. Count the lines at every stone: where the number is odd, a walk must begin or end.`); q.walked.fill(false); q.cur = -1; q.away = true; } }
      }
      if (quiz) land.draw(F_, q.walked, q.cur);
    }
    q.on = at; if (!quiz || me.down) return;
    if (hypot(x - land.NEVER[0], z - land.NEVER[1]) < 1.4) { q.stay += dt; if (q.stay > .8 && !q.told) { q.told = true; if (F_.never) return right(`Right, nobody can. ${F_.at.filter((_, i) => F_.lines.filter(l => l.includes(i)).length % 2).length} stones have an odd number of lines, and a walk has only two ends.`); fail(.45, 'It can be done! At most two stones have an odd number of lines. Begin on one of them.'); } } else { q.stay = 0; q.told = false; }
    if (q.t <= 0) { f.shut = 0; f.next = 8; fail(1, F_.never ? 'Time. It could not be done at all: four stones have an odd number of lines, and a walk has only two ends.' : 'Time. Begin where an odd number of lines meet, and you cannot go far wrong.'); endQuiz(); }
  }

  // ---------------------------------------------------------------- the organ: every note is silent on every so many marks, and two notes together only where both are
  let organ_ = null;
  function pipes(f) {
    const n = f.notes = (f.notes ?? -1) + 1, sets = f.shuts > 1 ? [[3, 4], [2, 5], [4, 6], [2, 3], [3, 6]] : [[4], [2, 3], [5], [2, 4]]; let list = sets[n % sets.length]; if (land.quiet(me.x, list).ok) list = sets.find(l => !land.quiet(me.x, l).ok) || list;
    organ_ = {f, list, t: 0, wait: f.shuts > 1 ? 2.9 : 2.7}; play('cast', .4); toll(.12); note(list.length > 1 ? `One note is silent on every ${list[0]}${NTH(list[0])} mark, the other on every ${list[1]}${NTH(list[1])}. Where are both silent?` : `The note is silent on every ${list[0]}${NTH(list[0])} mark.`, organ_.wait + .3); sayGoal();
  }
  const NTH = n => n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
  function stepOrgan(dt) {
    const o = organ_; if (!o) return; const f = o.f; if (f.dead || !below()) { organ_ = null; land.sound?.([], 0); return sayGoal(); }
    o.t += dt; if (o.done) { if (o.t > o.wait + .4) { organ_ = null; land.sound([], 0); } return; }
    if (f.shut > 0) f.shut = max(f.shut, .05); land.sound(o.list, .15 + .85 * clamp((o.t - o.wait * .45) / (o.wait * .55), 0, 1)); if (o.t < o.wait) return;
    o.done = true; const q = land.quiet(me.x, o.list); play('thunder', .5); me.bumped = .2; flash(f.x - 2, 4, f.z, 5, '#cfe8ff', .4);
    if (q.ok) { floater(me.x, me.y + 2.4, me.z, o.list.length > 1 ? `${q.at} is a multiple of ${o.list.join(' and of ')}` : `${q.at} is a multiple of ${o.list[0]}`, '#9dffb8', .95); play('solved', .25); }
    else { note(`Mark ${q.mark} was loud. ${o.list.length > 1 ? `Both are silent only on every ${q.L}${NTH(q.L)} mark: 0, ${q.L}${q.L * 2 < 17 ? ', ' + q.L * 2 : ''}` : `It is silent on 0, ${q.L}, ${q.L * 2}`}.`, 3); blow(f, Math.round(R.foeDamage(f.h) * .9)); } sayGoal();
  }

  // ---------------------------------------------------------------- Thorne among his averages: four of him, four lists of numbers, and one that has really been measured
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length, median = l => [...l].sort((a, b) => a - b)[l.length >> 1], spread = l => max(...l) - min(...l), dice = (n, most, ok) => { for (;;) { const l = Array.from({length: n}, () => 1 + Math.floor(Math.random() * most)); if (ok(l)) return l; } }, mixed = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  const GUISES = [
    {time: 18, head: 'Whose numbers are real?', how: 'All average 6. Strike the one that varies most', say: '“On average, I am here.”', make: () => [pick([[1, 5, 12, 6], [2, 11, 1, 10], [12, 3, 8, 1]]), [6, 6, 6, 6], mixed([5, 6, 7, 6]), mixed([5, 5, 7, 7])], no: l => `Those lie only ${spread(l)} apart. Nobody is that alike.`, yes: l => `From ${min(...l)} to ${max(...l)}: those are people. The rest was too good to be true.`},
    {time: 20, head: 'Whose average is 7?', how: 'Add up, divide by 3, and strike him', say: '“Today I average 7.”', make: () => [dice(3, 12, l => mean(l) === 7 && spread(l) > 3), ...mixed([18, 24, 15, 27]).slice(0, 3).map(s => dice(3, 12, l => l[0] + l[1] + l[2] === s && spread(l) > 3))], no: l => `${l.join(' + ')} is ${l[0] + l[1] + l[2]}, and a third of that is ${mean(l)}.`, yes: l => `${l.join(' + ')} is 21, and a third of that is 7.`},
    {time: 20, head: 'Whose median is 6?', how: 'The middle one, put in order. Strike him', say: '“My median is 6.”', make: () => [dice(5, 15, l => median(l) === 6 && mean(l) !== 6 && new Set(l).size === 5), ...[4, 8, 9].map(m => dice(5, 15, l => median(l) === m && new Set(l).size === 5 && l.includes(6)))], no: l => `In order that is ${[...l].sort((a, b) => a - b).join(', ')}. The one in the middle is ${median(l)}.`, yes: l => `${[...l].sort((a, b) => a - b).join(', ')}: 6 stands in the middle, however rich the last one is.`}];
  function averages(f, dt) {
    f.next = (f.next ?? 6) - dt; const h = bout, times = f.asked ?? 0;
    if (!quiz) {
      const due = times < 3 && f.hp < f.d.health * [2, .7, .4][times]; if (!h || me.down || !(due || (f.next <= 0 && !f.st.staggered && !f.st.stunned))) return false;
      const ask = GUISES[times < 3 ? times : Math.floor(Math.random() * 3)], sets = ask.make(), order = mixed([0, 1, 2, 3]), way = atan2(-cos(cam.yaw), -sin(cam.yaw)), copies = order.map((k, i) => { const a = way + (i - 1.5) * .5, tag = nameTag(sets[k].join(' · ')); tag.classList.add('figures'); return {x: h.x + cos(a) * 8, z: h.z + sin(a) * 8, list: sets[k], real: !k, tag, high: i % 2}; });
      f.asked = times + 1; f.under = {}; f.sink = 30; f.wind = 0; target = null; quiz = {f, ask, copies, t: ask.time, title: ask.head, mark: {remove() { for (const c of copies) c.tag.remove(); }}}; land.copies(copies); for (const c of copies) flash(c.x, ground(c.x, c.z) + 1.2, c.z, 1.6, '#bfe9ff', .5); flash(f.x, f.y + 1, f.z, 2, '#fff', .4); play('page', .7); toll(.2); note(ask.say, 1.8); return true;
    }
    const q = quiz, said = `${q.ask.how}. ${Math.ceil(q.t)} seconds`; if (said !== q.said) { q.said = said; sayGoal(); }
    f.shut = max(f.shut || 0, .1); f.wait = max(f.wait, 1); f.wind = 0; f.speed = 0; if (!me.down) q.t -= dt;
    for (const c of q.copies) { const p = !c.gone && onScreen(c.x, ground(c.x, c.z) + 2.55 + c.high * .75, c.z); c.tag.hidden = !p || state !== 'play'; if (p) c.tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    if (q.t <= 0) unmask(null); return true;
  }
  /** The hero has struck one of the four; or the time is up. */
  function unmask(c) {
    if (quiz.hit) return quiz.hit(c); const q = quiz, f = q.f, real = q.copies.find(c => c.real); if (c && !c.real) { c.gone = true; c.tag.hidden = true; land.copies(q.copies); play('thunder', .35); me.bumped = .15; bolt(new T.Vector3(c.x, ground(c.x, c.z) + 9, c.z), new T.Vector3(c.x, ground(c.x, c.z), c.z), '#bfe0ff', .15); spark(c.x, ground(c.x, c.z) + 1.2, c.z, '#fff6da', 30, 5, 1, 4); note(q.ask.no(c.list), 4); return blow(f, Math.round(R.foeDamage(f.h) * .45)); }
    Object.assign(f, {under: null, sink: 0, shut: 0, x: real.x, z: real.z, y: ground(real.x, real.z), next: 9, kx: 0, kz: 0}); f.yaw = atan2(f.x - me.x, f.z - me.z); flash(f.x, f.y + 1, f.z, 2.4, '#bfe9ff', .5); target = f;
    if (c) { R.foeStagger(f.h, 3.4); f.wait = 3.8; play('solved', .5); floater(f.x, f.y + 2.6, f.z, 'found', '#9dffb8', 1.2); note(q.ask.yes(c.list), 4); } else { note(`Time. It was the one with ${real.list.join(', ')}.`, 4); f.wait = 1.6; blow(f, R.foeDamage(f.h)); } endQuiz();
  }

  // ---------------------------------------------------------------- the last six ask as well: one question, a few answers on the ground, and exactly one of them is right (home.js)
  const COLOURS = ['#ffd24a', '#4fd8c0', '#ff7ab0'];
  const RIDDLES = {
    barao_pedra_morta(f, stage) {
      const q = Riddles.fields(stage, land), [X, Z] = land.YARD, U = land.U, spots = q.list.map((o, i) => { const [cx, cz] = land.CORNERS[i], [mx, mz] = o.mid; return {...o, color: COLOURS[i], label: o.name, x: X + (cx + mx) * U, z: Z + (cz + mz) * U, up: .7, holds: (x, z) => land.within(o.own, (x - X) / U - cx, (z - Z) / U - cz)}; });
      land.fields(spots); pose(f, q, spots, {map: true, stand: [X + 9, Z], end: ok => { for (const s of spots) if (!s.ok) for (let i = 0; i < 4; i++) { const x = s.x + range(-1, 1), z = s.z + range(-1, 1); spark(x, ground(x, z) + .2, z, '#c9764a', 9, 6, .8, 9); } if (!ok) play('thunder', .45); }});
    },
    diretor_crane(f, stage) {
      const q = Riddles.tickets(stage), h = bout, way = atan2(-cos(cam.yaw), -sin(cam.yaw)), spots = q.list.map((o, i) => { const a = way + (i - 1) * .62; return {...o, label: o.text, x: h.x + cos(a) * 7.2, z: h.z + sin(a) * 7.2, up: 3.1 + (i === 1 ? .75 : 0)}; });
      land.tickets(spots); pose(f, q, spots, {copies: spots, hit: s => settle(s), stand: [h.x + cos(way) * 9.3, h.z + sin(way) * 9.3]});
    },
    senador_montenor(f, stage) {
      const q = Riddles.urns(stage, land.URNS.map(u => u[0])), h = bout, n = q.list.length, from = atan2(me.z - h.z, me.x - h.x) + PI / n, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / n; return {...o, label: o.text, name: `the ${land.URNS[i][0]} urn`, x: h.x + cos(a) * 6.4, z: h.z + sin(a) * 6.4, r: 2, up: 2.3}; });
      land.urns(spots); pose(f, q, spots, {stand: [h.x, h.z]});
    },
    barao(f, stage) {
      const q = Riddles.waltz(stage), spots = Array.from({length: 25}, (_, i) => { const [x, z] = land.tilePos(i + 1); return {n: i + 1, name: String(i + 1), x, z, holds: (x, z) => land.tileAt(x, z) === i + 1, ok: i + 1 === q.next, why: `Not ${i + 1}. ${q.next} was next. ${q.why}`}; });
      pose(f, q, spots, {stand: land.ENGINE, each: o => { const k = Math.floor((q.time - o.t) / .75); land.dance(n => q.list.includes(n) && q.list.indexOf(n) <= k ? (q.list.indexOf(n) === k ? '#ffe14a' : '#ff9a2e') : o.at?.n === n ? '#2f7bff' : ''); if (k !== o.step && k < q.list.length) { o.step = k; const [x, z] = land.tilePos(q.list[k]); floater(x, 1.2, z, String(q.list[k]), '#ffe08a', 1.1); play('page', .25); } }, end: () => land.dance(null)});
    },
    machine_rio(f) {
      clearBlasts(); // it stops counting
      const q = Riddles.price(), spots = q.list.map((o, i) => ({...o, label: o.text, name: o.text, x: 306, z: (i - 1) * 5.4, r: 1.9, up: 1})); land.plates(spots); pose(f, q, spots, {end: ok => { if (ok) f.answered = true; }});
    },
    joao(f) {
      const mine = !f.wards && f.hp < f.d.health * .45 && !f.mine, q = Riddles.owner(f.gone ??= [], mine, f.thanked ??= []), at = mixed([[302.6, -5.6], [302.6, 5.6], [311, -5.6], [311, 5.6]]), spots = q.list.map((o, i) => ({...o, label: o.name, x: at[i][0], z: at[i][1], r: 1.9, up: 2.5, look: [307, 0]})); if (q.text) f.gone.push(q.text); land.shades(spots);
      pose(f, q, spots, {stand: [317.5, 0], end: ok => { if (!ok) return; if (mine) f.mine = true; if (!f.wards) return; f.wards--; f.thanked.push(q.friend); const p = helper(q.friend); if (p.at) { tube(new T.Vector3(p.at.x, 1.4, p.at.z), new T.Vector3(f.x, 1.3, f.z), .16, '#ffe08a', .8); p.at.body.cast?.('#ffe08a'); } flash(f.x, 1.3, f.z, 3, '#ffe08a', .7); play('parry', .5); return `${p.name} takes it off him. ${f.wards ? `${f.wards === 1 ? 'One ward is' : 'Two wards are'} left.` : 'Now nothing protects him!'}`; }});
    }};
  RIDDLES.ruy_falcao = (f, stage) => {
    const q = Riddles.wager(stage), h = bout, from = atan2(me.z - h.z, me.x - h.x) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, name: `the ${land.RUGS[i][0]} carpet`, x: h.x + cos(a) * 6.4, z: h.z + sin(a) * 6.4, r: 1.95, up: 1.7}; });
    land.carpets(spots); pose(f, q, spots, {stand: [h.x, h.z]});
  };
  RIDDLES.vrettos = (f, stage) => {
    const q = Riddles.plates(stage), h = bout, from = atan2(me.z - h.z, me.x - h.x) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, name: `the ${land.TILES[i][0]} plate`, x: h.x + cos(a) * 6.4, z: h.z + sin(a) * 6.4, r: 1.95, up: 1.7}; });
    land.plates(spots); pose(f, q, spots, {stand: [h.x, h.z]});
  };
  RIDDLES.orlov = (f, stage) => {
    const q = Riddles.links(stage), h = bout, from = atan2(me.z - h.z, me.x - h.x) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, name: `the ${land.RUGS[i][0]} rug`, x: h.x + cos(a) * 6.4, z: h.z + sin(a) * 6.4, r: 2, up: 1.7}; });
    land.rugs(spots); pose(f, q, spots, {stand: [h.x, h.z]});
  };
  /** The three heads show their ballots, favourite first, and the hero has to know how it will end. */
  RIDDLES.zmey_gorynych = (f, stage) => {
    const q = Riddles.votes(stage), [X, Z] = land.SPRING, from = atan2(me.z - Z, me.x - X) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3, name = `the ${o.text} place`; return {...o, label: o.text, name, x: X + cos(a) * 7.2, z: Z + sin(a) * 7.2, r: 2, up: 1.2}; });
    if (steed) climbDown(true); { const l = hypot(me.x - X, me.z - Z) || 1, k = clamp(l, 8, 10); if (k !== l) { me.x = X + (me.x - X) / l * k; me.z = Z + (me.z - Z) / l * k; me.y = ground(me.x, me.z); flash(me.x, me.y + 1, me.z, 1.6, '#ffb48a', .3); } cam.yaw = atan2(me.x - X, me.z - Z); cam.free = 1; } clearBlasts();
    const heads = q.ballots.map(b => { const tag = nameTag(''); tag.classList.add('figures', 'sign'); tag.firstChild.innerHTML = `<svg width="86" height="28" viewBox="0 0 86 28" role="img" aria-label="${b.map(c => Riddles.CLR[c]).join(', then ')}">${b.map((c, i) => `<circle cx="${15 + i * 28}" cy="14" r="${[12, 10, 8][i]}" fill="${land.RUGS[c][1]}" stroke="#0f1c56" stroke-width="2"/>`).join('')}</svg>`; return tag; });
    const dots = (b, x, y, k) => b.map((c, i) => `<circle cx="${x + [9, 25, 38][i] * k}" cy="${y}" r="${[8, 6, 4][i] * k}" fill="${land.RUGS[c][1]}" stroke="#fff" stroke-width="1.4"/>`).join('');
    q.figure = `<svg viewBox="0 0 156 24" role="img" aria-label="${q.ballots.map((b, i) => `Head ${i + 1}: ${b.map(c => Riddles.CLR[c]).join(', ')}`).join('. ')}">${q.ballots.map((b, i) => `<rect x="${i * 53}" y="1" width="50" height="22" rx="4" fill="#0f1c56"/>` + dots(b, i * 53 + 2, 12, 1)).join('')}</svg>`;
    land.rugs(spots); pose(f, q, spots, {stand: [X, Z], each: () => heads.forEach((tag, i) => { const p = onScreen(...f.body.where(i, f)); tag.hidden = !p || innerWidth < 900 || state !== 'play'; if (p) tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }), end: () => { for (const s of spots) if (!s.ok) { flash(s.x, ground(s.x, s.z) + 1, s.z, 4, '#ff8a3a', .7); for (let i = 0; i < 4; i++) spark(s.x + range(-1.4, 1.4), ground(s.x, s.z) + .3, s.z + range(-1.4, 1.4), i % 2 ? '#ffb02e' : '#ff5a2a', 14, 6, 1.1, 5); tube(new T.Vector3(f.x, f.y + 4, f.z), new T.Vector3(s.x, ground(s.x, s.z) + .3, s.z), .3, '#ff9a3a', .5); } play('thunder', .6); me.bumped = .3; }});
    const own = quiz.mark; quiz.mark = {remove() { own.remove(); for (const t of heads) t.remove(); }};
  };
  RIDDLES.dray = (f, stage) => {
    const q = Riddles.clay(stage), h = bout, from = atan2(me.z - h.z, me.x - h.x) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, name: `the ${land.RUGS[i][0]} carpet`, x: h.x + cos(a) * 6.4, z: h.z + sin(a) * 6.4, r: 2, up: 1.7}; });
    land.rugs(spots); pose(f, q, spots, {stand: [h.x, h.z]});
  };
  /** The water rises, and three places are higher than the rest. One has to know how high it will come. */
  RIDDLES.tiamat = (f, stage) => {
    const q = Riddles.flood(stage), [X, Z] = land.SPRING, from = atan2(me.z - Z, me.x - X) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, name: `the ${land.RUGS[i][0]} place`, x: X + cos(a) * 7.2, z: Z + sin(a) * 7.2, r: 2, up: 1.2}; });
    if (steed) climbDown(true); { const l = hypot(me.x - X, me.z - Z) || 1, k = clamp(l, 8, 10); if (k !== l) { me.x = X + (me.x - X) / l * k; me.z = Z + (me.z - Z) / l * k; me.y = ground(me.x, me.z); flash(me.x, me.y + 1, me.z, 1.6, '#a8fff4', .3); } cam.yaw = atan2(me.x - X, me.z - Z); cam.free = 1; } clearBlasts();
    land.rugs(spots); land.tide(1); pose(f, q, spots, {stand: [X, Z], end: () => { land.tide(0); for (const s of spots) if (!s.ok) { flash(s.x, ground(s.x, s.z) + 1, s.z, 4, '#5af0e8', .6); for (let i = 0; i < 4; i++) spark(s.x + range(-1.4, 1.4), ground(s.x, s.z) + .3, s.z + range(-1.4, 1.4), i % 2 ? '#c8fff4' : '#2fb0b4', 14, 6, 1.1, 5); } play('thunder', .5); me.bumped = .3; }});
  };
  // ---------------------------------------------------------------- the three in the open sea
  /** Steps back, so that there is room between the hero and what is about to ask. */
  function makeRoom(from, to, tone) {
    const [X, Z] = land.SPRING; if (steed) climbDown(true); const l = hypot(me.x - X, me.z - Z) || 1, k = clamp(l, from, to); if (k !== l) { me.x = X + (me.x - X) / l * k; me.z = Z + (me.z - Z) / l * k; me.y = ground(me.x, me.z); flash(me.x, me.y + 1, me.z, 1.6, tone, .3); } cam.yaw = atan2(me.x - X, me.z - Z); cam.free = 1;
  }
  /** Three rings on the water around the one who asks; only one of them is safe. */
  function onRings(f, q, tone, gone) {
    makeRoom(8, 10, tone); clearBlasts(); const [X, Z] = land.SPRING, from = atan2(me.z - Z, me.x - X) + PI / 3, spots = q.list.map((o, i) => { const a = from + i * 2 * PI / 3; return {...o, label: o.text, x: X + cos(a) * 7.2, z: Z + sin(a) * 7.2, r: 2, up: 1.2}; });
    land.rugs(spots); pose(f, q, spots, {stand: [X, Z], end: () => { for (const s of spots) if (!s.ok) gone(s); play('thunder', .5); me.bumped = .3; }});
  }
  RIDDLES.kraken = (f, stage) => onRings(f, Riddles.arms(stage), '#c79aff', s => { flash(s.x, ground(s.x, s.z) + 1, s.z, 4, '#a45aff', .6); tube(new T.Vector3(f.x, f.y + 3, f.z), new T.Vector3(s.x, ground(s.x, s.z), s.z), .4, '#c0506a', .5); spark(s.x, ground(s.x, s.z) + .3, s.z, '#d8c8ff', 40, 6, 1.1, 6); });
  RIDDLES.storm_dragon = (f, stage) => onRings(f, Riddles.bolts(stage), '#cfd8ff', s => { for (let i = 0; i < 3; i++) bolt(new T.Vector3(s.x + range(-3, 3), 18, s.z + range(-3, 3)), new T.Vector3(s.x + range(-1, 1), ground(s.x, s.z), s.z + range(-1, 1)), '#e8ecff', .14); flash(s.x, ground(s.x, s.z) + 1, s.z, 4, '#9ab0ff', .6); });
  RIDDLES.leviathan = (f, stage) => {
    const q = Riddles.coils(stage), splash = s => { flash(s.x, ground(s.x, s.z) + 1, s.z, 3, '#5af0e8', .6); for (let i = 0; i < 4; i++) spark(s.x + range(-1.2, 1.2), ground(s.x, s.z) + .3, s.z + range(-1.2, 1.2), i % 2 ? '#c8fff4' : '#2fb0b4', 14, 6, 1.1, 5); }; if (!q.ring) return onRings(f, q, '#a8fff4', splash);
    const [X, Z] = land.SPRING, U = q.N > 6 ? 2.15 : 2.8, half = (q.N - 1) / 2 * U, spots = q.list.map((o, i) => ({...o, label: land.RUGS[i][0], name: `the ${land.RUGS[i][0]} ring`, tone: land.RUGS[i][1], x: X + o.p[0] * U, z: Z + o.p[1] * U, r: U * .5, up: .9})); if (steed) climbDown(true); clearBlasts();
    Object.assign(me, {x: X - half - 1.7, z: Z}); me.y = ground(me.x, me.z); flash(me.x, me.y + 1, me.z, 1.6, '#a8fff4', .3); cam.yaw = me.yaw = -PI / 2; cam.pitch = .5; cam.free = 1.5; for (const m of mates) { m.x = me.x - 1.5; m.z = me.z + (m.i ? 1.6 : -1.6); } f.bare = true; land.rugs(spots); land.coils(q.ring.map(([x, z]) => [X + x * U, Z + z * U]));
    pose(f, q, spots, {map: true, draw: coilMap, ring: q.ring.map(([x, z]) => [x * U, z * U]), size: half, stand: [X + half + 1.9, Z], end: () => { f.bare = false; for (const s of spots) if (!s.ok) splash(s); play('thunder', .5); me.bumped = .3; }});
  };
  /** Her body from above, turned the way the hero is looking. */
  function coilMap(q) {
    const c = $('sand'), g = c.getContext('2d'), [X, Z] = land.SPRING, S = 146 / (q.size * 1.42 + 1), a = cam.yaw, at = (x, z) => [160 + (x * cos(a) - z * sin(a)) * S, 160 + (x * sin(a) + z * cos(a)) * S]; c.hidden = false; g.clearRect(0, 0, 320, 320); g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); g.strokeStyle = '#1f41b4'; g.lineWidth = 4; g.stroke(); g.lineJoin = 'round';
    g.beginPath(); for (const p of q.ring) g.lineTo(...at(...p)); g.closePath(); g.strokeStyle = '#17606f'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#4fd0c0'; g.lineWidth = 3; g.stroke();
    for (const s of q.spots) { g.beginPath(); g.arc(...at(s.x - X, s.z - Z), 11, 0, 7); g.fillStyle = s.tone; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); }
    const [x, y] = at(clamp(me.x - X, -q.size * 1.35, q.size * 1.35), clamp(me.z - Z, -q.size * 1.35, q.size * 1.35)); g.save(); g.translate(x, y); g.rotate(a - me.yaw); g.fillStyle = '#7a2fc0'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 10); g.lineTo(-11, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  /** Between two questions: arms in some order, lightning where the hero is going, a wave that runs along a line. */
  const STRIKES = {
    kraken: {say: 'The arms come down one after the other. Keep moving!', tone: '#ff9ab0', place: i => { const a = range(0, 7), d = i ? range(1, 4.5) : 0; return [me.x + cos(a) * d, me.z + sin(a) * d]; }, term: i => String(i + 1)},
    storm_dragon: {say: 'The air smells of lightning. Do not stand still!', tone: '#cfd8ff', place: i => [me.x + sin(me.yaw) * -min(me.speed, 6) * .5 * i + range(-1.4, 1.4), me.z + cos(me.yaw) * -min(me.speed, 6) * .5 * i + range(-1.4, 1.4)], term: () => ''},
    leviathan: {say: 'A wave runs straight at you. Step out of its way!', tone: '#a8fff4', place: (i, n, f) => { const k = 2.6 + i * 2.7, a = atan2(me.x - f.x, me.z - f.z); return [f.x + sin(a) * k, f.z + cos(a) * k]; }, term: () => ' '}};
  function strikes(f, dt) {
    f.lash = (f.lash ?? 7) - dt; if (f.lash > 0 || quiz || me.down || f.rise > 0 || f.shut > 0 || f.st.staggered || f.st.stunned || f.hp > f.d.health * .92) return; f.lash = range(6.5, 9);
    const w = STRIKES[f.d.id], n = 4 + (f.hp < f.d.health * .5) + (f.hp < f.d.health * .25), damage = Math.round(R.foeDamage(f.h) * .5); for (let i = 0; i < n; i++) { const [x, z] = w.place(i, n, f), o = {x, z}; keepIn(o, .4); mark(f, o.x, o.z, 1 + i * (f.d.id === 'leviathan' ? .16 : .4), damage, w.term(i)); const b = blasts[blasts.length - 1]; b.night = !b.sky; b.ring.material.color.set(w.tone); }
    f.wait = max(f.wait, 1.4); if (!warned['lash' + f.d.id]) { warned['lash' + f.d.id] = 1; note(w.say, 4); }
  }
  /** The pool fills from below, and then she is in it. */
  function wellUp(f, dt) {
    if (!(f.rise > 0)) return false; f.rise = max(0, f.rise - dt * .4); f.sink = 6 * f.rise * f.rise; f.speed = 0; land.tide(f.rise > 0 ? 1 : 0); spark(f.x + range(-4, 4), ground(f.x, f.z) + .3, f.z + range(-4, 4), '#a8fff4', 6, 6, .8, 7); me.bumped = .1; if (!f.rise) { f.sink = 0; play('thunder', .7); flash(f.x, f.y + 1, f.z, 4, '#a8fff4', .5); } return true;
  }
  /** It comes down out of the sky, on fire, and lands on the ice. */
  function alight(f, dt) {
    if (!(f.rise > 0)) return false; f.rise = max(0, f.rise - dt * .45); f.sink = -15 * f.rise * f.rise; f.speed = 0; f.body.fly?.(f.rise > 0); if (!f.rise) { f.sink = 0; play('thunder', .7); me.bumped = .4; flash(f.x, f.y + 1, f.z, 4, '#ffd0a0', .5); spark(f.x, f.y + .4, f.z, '#ffffff', 60, 8, 1, 6); } return true;
  }
  /** Who takes a stolen ward off João: the friend who knows it best, if they are here, or else whoever is. */
  function helper(id) { const all = [...mates, ...folk], at = all.find(p => p.id === id) || mates[0] || all[0]; return {at, name: at ? at.name.split(',')[0] : 'The Grimoire'}; }
  /** Asks. `spots` are the answers: {x, z, r or holds(x, z), ok, why, label, up}. */
  function pose(f, riddle, spots, more) {
    for (const s of spots) if (s.label) { s.tag = nameTag(s.label); s.tag.classList.add('figures'); }
    const at = spots.find(s => stands(s)); f.asked = (f.asked ?? 0) + 1; f.wind = 0; f.kx = f.kz = 0; quiz = {f, riddle, spots, t: riddle.time, title: riddle.title, from: at, at, stay: 0, ...more, mark: {remove() { for (const s of spots) s.tag?.remove(); }}};
    if (more.stand) { flash(f.x, f.y + 1, f.z, 1.6, '#fff', .3); [f.x, f.z] = more.stand; f.y = ground(f.x, f.z); flash(f.x, f.y + 1, f.z, 1.8, color(f.d.element), .4); } play('page', .7); toll(.2); note(riddle.say, 2.6);
  }
  const stands = s => s.holds ? s.holds(me.x, me.z) : hypot(me.x - s.x, me.z - s.z) < s.r, CHOOSE = 1.9;
  function riddle(f, dt) {
    const id = f.d.id; f.next = (f.next ?? (id === 'joao' ? 3.5 : 5)) - dt; if (id === 'joao') { f.wards ??= 3; f.body.wards(f.wards); f.shut = f.wards ? .1 : quiz ? f.shut : 0; }
    if (quiz?.f !== f) {
      const n = f.asked ?? 0, calm_ = !f.st.staggered && !f.st.stunned, due = id === 'machine_rio' ? !f.answered && f.hp < f.d.health * .55 && f.next <= 0 && !(f.shut > 0) : id === 'joao' ? calm_ && (f.next <= 0 || !f.wards && !f.owned && f.hp < f.d.health * .45 && (f.owned = true)) : n < 3 && f.hp < f.d.health * [2, .7, .4][n] || f.next <= 0 && calm_;
      if (me.down || quiz || !due) return false; RIDDLES[id](f, n < 3 ? n : Math.floor(Math.random() * 3)); return true;
    }
    const q = quiz; f.shut = .1; f.wait = max(f.wait, 1); f.wind = 0; f.speed = 0; if (f.d.speed) f.yaw += turn(f.yaw, atan2(f.x - me.x, f.z - me.z)) * min(1, dt * 6); if (me.down) return true;
    q.t -= dt; const at = q.copies ? null : q.spots.find(s => stands(s)); if (at !== q.from) q.from = null; // where the hero happened to stand when he was asked is not an answer yet
    q.stay = at && at === q.at && !q.from && me.speed < .5 ? q.stay + dt : 0; q.at = at; q.each?.(q); if (q.map) (q.draw || landMap)(q);
    for (const s of q.spots) if (s.tag) { const p = !s.gone && onScreen(s.x, ground(s.x, s.z) + s.up, s.z); s.tag.hidden = !p || state !== 'play'; s.tag.classList.toggle('here', s === at && !q.from); if (p) s.tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    const said = q.stay > .3 ? `You choose ${at.name || at.label}` : `${q.riddle.how}. ${Math.ceil(max(0, q.t))} seconds`; if (said !== q.said) { q.said = said; sayGoal(); }
    if (q.stay > CHOOSE) settle(at); else if (q.t <= 0) settle(at); return true;
  }
  /** The hero has chosen, or the time is up. */
  function settle(s) {
    const q = quiz, f = q.f, ok = s ? s.ok : !!q.riddle.none, hurt = R.foeDamage(f.h);
    if (s && !ok && q.copies) { s.gone = true; s.tag.hidden = true; land.copies(q.spots); play('thunder', .35); me.bumped = .15; spark(s.x, ground(s.x, s.z) + 1.7, s.z, '#fff6da', 30, 5, 1, 4); note(s.why, 4); return blow(f, Math.round(hurt * .45)); }
    const more = q.end?.(ok, s); f.shut = f.wards ? .1 : 0; f.next = f.d.id === 'joao' ? (f.wards ? 5 : 14) : f.d.id === 'machine_rio' ? 14 : 9; endQuiz();
    if (ok) { floater(me.x, me.y + 2.4, me.z, 'right', '#9dffb8', 1.2); play('solved', .5); if (!f.wards) { R.foeStagger(f.h, 3.6); f.wait = 4; target = f; } note(more ? `${q.riddle.yes.split('. ')[0]}. ${more}` : q.riddle.yes, 5); }
    else { me.bumped = .25; play('thunder', .4); note(s ? s.why : q.riddle.late, 5); f.wait = 1.6; blow(f, hurt); }
  }
  /** The fields from above, turned the way the hero is looking. */
  function landMap(q) {
    const c = $('sand'), g = c.getContext('2d'), S = 14.6, a = cam.yaw, turn = (x, z) => { x -= bout.x; z -= bout.z; return [160 + (x * cos(a) - z * sin(a)) * S, 160 + (x * sin(a) + z * cos(a)) * S]; }, U = land.U;
    c.hidden = false; g.clearRect(0, 0, 320, 320); g.fillStyle = '#f4e8d2'; g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); g.strokeStyle = '#1f41b4'; g.lineWidth = 4; g.stroke(); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of q.spots) { g.beginPath(); for (const [x, z] of s.corners) g.lineTo(...turn(bout.x + x * U, bout.z + z * U)); g.closePath(); g.fillStyle = s.color; g.fill(); g.strokeStyle = '#0f1c56'; g.lineWidth = 5; g.stroke(); }
    g.fillStyle = '#0f1c56'; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (hypot(i, j) < 5.1) { g.beginPath(); g.arc(...turn(bout.x + i * U, bout.z + j * U), 3.6, 0, 7); g.fill(); }
    g.font = 'bold 36px Georgia, serif'; g.lineWidth = 7; g.strokeStyle = '#fff'; for (const s of q.spots) { const p = turn(s.x, s.z); g.strokeText(s.name, ...p); g.fillText(s.name, ...p); }
    const [x, y] = turn(me.x, me.z); g.fillStyle = '#7a2fc0'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 12, y + 11); g.lineTo(x - 12, y + 11); g.closePath(); g.stroke(); g.fill();
  }
  /** The machine in Rio has a piece of every other machine in it, and uses one after the other. */
  const working = () => !!(tally || beads.length || organ_ || blasts.length);
  function everything(f) { if (working()) { f.again = .4; return; } f.works = (f.works ?? -1) + 1; [series, count, pipes][f.works % 3](f); }

  /** Which of the four the hero is aiming at, or can reach with a fist. */
  function pointed(arm) {
    const all = quiz.copies.filter(c => !c.gone); if (arm) return all.filter(c => hypot(c.x - me.x, c.z - me.z) < 2.3 && ((c.x - me.x) * -sin(me.yaw) + (c.z - me.z) * -cos(me.yaw)) > 0).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0];
    const c = camera.position, d = camera.getWorldDirection(V), l = hypot(d.x, d.z) || 1e-6; return all.map(o => { const k = ((o.x - c.x) * d.x + (o.z - c.z) * d.z) / l, off = abs((o.x - c.x) * d.z - (o.z - c.z) * d.x) / l, y = c.y + d.y * k / l - ground(o.x, o.z); return {o, k, ok: k > 0 && off < .95 && y > -.5 && y < 4.4}; }).filter(r => r.ok).sort((a, b) => a.k - b.k)[0]?.o;
  }

  // ---------------------------------------------------------------- the Colossus calls people by age and by shift, and lightning comes for everybody whom it has called
  let census_ = null;
  const CALLS = [[
    {say: 'everybody over 40', hit: a => a > 40, why: 'Over 40 means 50, 60 and 70. At 40 one is left alone.'},
    {say: 'everybody who is under 30 or works at night', hit: (a, s) => a < 30 || s === 2, why: '“Or” takes both groups. One has to be out of each of them: 30 or older, and not at night.'},
    {say: 'everybody except the evening shift', hit: (a, s) => s !== 1, why: 'Only the evening row was left alone.'},
    {say: 'everybody above the average of 10, 20 and 60', hit: a => a > 30, why: '10 + 20 + 60 is 90, and a third of that is 30.'}], [
    {say: 'everybody who is over 20 and does not work at night', hit: (a, s) => a > 20 && s !== 2, why: '“And” takes only those who are both. It is enough to be 20 or younger, or to work at night.'},
    {say: 'everybody under the average of 20, 30, 40 and 70', hit: a => a < 40, why: '20 + 30 + 40 + 70 is 160, and a quarter of that is 40.'},
    {say: 'everybody except the night workers over 40', hit: (a, s) => !(s === 2 && a > 40), why: 'Three squares were left alone: 50, 60 and 70, at night.'},
    {say: 'everybody above the median of 10, 20, 30, 40 and 70', hit: a => a > 30, why: 'The median is the number in the middle, 30. The 70 does not move it.'},
    {say: 'everybody less than 25 away from 40', hit: a => abs(a - 40) < 25, why: 'From 20 to 60 they are all within 25 of 40. Only 10 and 70 are not.'}]];
  function census(f) {
    const n = f.calls = (f.calls ?? -1) + 1, all = CALLS[f.shuts > 1 ? 1 : 0], own = land.cellAt(me.x, me.z); let r = all[n % all.length]; if (!r.hit(own.age, own.shift) || r === f.last) r = pick(all.filter(r => r !== f.last && r.hit(own.age, own.shift))) || r; f.last = r;
    census_ = {f, r, t: 0, wait: f.shuts > 1 ? 5.2 : 4.7}; play('page', .8); toll(.12); note(`It calls ${r.say}!`, census_.wait + .2); sayGoal();
  }
  function stepCensus(dt) {
    const o = census_; if (!o) return; const f = o.f; if (f.dead || !below()) { census_ = null; land.cards?.(null, 0); return sayGoal(); }
    o.t += dt; if (o.done) { if (o.t > o.wait + .4) { census_ = null; land.cards(null, 0); } return; }
    if (f.shut > 0) f.shut = max(f.shut, .05); land.cards(o.r.hit, clamp(.1 + o.t / o.wait * .9, 0, 1)); if (o.t < o.wait) return;
    o.done = true; const c = land.cellAt(me.x, me.z), name = `${c.age}, ${land.SHIFTS[c.shift]}`; play('thunder', .55); me.bumped = .2; for (let i = 0; i < 5; i++) { const x = 300 + Math.floor(range(0, 6.99)) * 3, z = (Math.floor(range(0, 2.99)) - 1) * 4, q = land.cellAt(x, z); if (o.r.hit(q.age, q.shift)) bolt(new T.Vector3(x, 9.6, z), new T.Vector3(x, 0, z), '#9fc4ff', .12); }
    if (!o.r.hit(c.age, c.shift)) { floater(me.x, me.y + 2.4, me.z, `${name}: not called`, '#9dffb8', .95); play('solved', .25); }
    else { bolt(new T.Vector3(me.x, 9.6, me.z), new T.Vector3(me.x, 0, me.z), '#dfeaff', .16); note(`You stood on ${name}. ${o.r.why}`, 3.6); blow(f, Math.round(R.foeDamage(f.h) * .9)); } sayGoal();
  }

  // ---------------------------------------------------------------- the Sand Reckoner asks for a number, and sand falls on nine of ten powers of ten; the Bronze Mechanism moves a hand, and lightning strikes eleven of twelve signs
  let reckon_ = null;
  function reckon(f) {
    const own = land.fieldAt(me.x, me.z); const dial = !!land.hand; let r; if (dial) land.hand(f.hand ??= 5, 0); do r = dial ? Riddles.dial(f.shuts > 1 ? 1 : 0, f.hand) : Riddles.grains(f.shuts > 1 ? 1 : 0); while (r.e === own || r.e === f.last); f.last = r.e;
    reckon_ = {f, r, t: 0, wait: (f.shuts > 1 ? 6.4 : 5.8) + (dial ? f.shuts > 1 ? 1.4 : .6 : 0)}; f.body.count(r.e); play('page', .8); toll(.12); note(`${r.title || 'How many?'} ${r.say}`, reckon_.wait + .2); sayGoal();
  }
  function stepReckon(dt) {
    const o = reckon_; if (!o) return; const f = o.f; if (f.dead || !below()) { reckon_ = null; f.body.count(-1); land.sands?.(-1, 0); return sayGoal(); }
    o.t += dt; if (o.done) { if (o.t > o.wait + .5) { reckon_ = null; land.sands(-1, 0); } return; }
    if (f.shut > 0) f.shut = max(f.shut, .05); land.sands(o.r.e, clamp(o.t / o.wait, 0, 1)); if (o.t < o.wait) return;
    o.done = true; f.body.count(-1); land.fall(o.r.e); play('thunder', .4); me.bumped = .2; const dial = !!land.hand; if (dial) { land.hand(o.r.from, o.r.by); f.hand = o.r.e; } for (let e = 0; e < (land.FIELDS || 10); e++) if (e !== o.r.e) { const [x, z] = land.fieldPos(e); spark(x, .3, z, dial ? '#bfeaff' : '#f3cd86', 10, 5, .8, 9); }
    if (land.fieldAt(me.x, me.z) === o.r.e && (dial || abs(me.z) < 6.6 && me.x > land.fieldPos(0)[0] - 2.1 && me.x < land.fieldPos(4)[0] + 2.1)) { floater(me.x, me.y + 2.4, me.z, o.r.why, '#9dffb8', .95); play('solved', .25); }
    else { note(`${o.r.why}${dial ? ' was the quiet one.' : '. That was the dry square.'}`, 3.6); blow(f, Math.round(R.foeDamage(f.h) * .9)); } sayGoal();
  }

  // ---------------------------------------------------------------- the Frozen Chain lets a light walk along the lines, and frost comes up from every stone where it can end
  let wander_ = null;
  function wander(f) {
    const r = Riddles.walk(f.shuts > 1 ? 1 : 0, land.fieldAt(me.x, me.z), land.LINES); wander_ = {f, r, t: 0, wait: 8}; land.walk(r.on, r.from); play('page', .8); toll(.12); note(`${r.say}!`, 5); sayGoal();
  }
  function stepWander(dt) {
    const o = wander_; if (!o) return; const f = o.f; if (f.dead || !below()) { wander_ = null; land.walk?.(null); return sayGoal(); }
    o.t += dt; if (o.done) { if (o.t > o.wait + 1.1) { wander_ = null; land.walk(null); } return; }
    if (f.shut > 0) f.shut = max(f.shut, .05); land.tremble(clamp(o.t / o.wait, 0, 1)); if (o.t < o.wait) return;
    o.done = true; land.freeze(o.r.hit); play('thunder', .4); me.bumped = .2; const own = land.fieldAt(me.x, me.z); for (const e of o.r.hit) { const [x, z] = land.fieldPos(e); spark(x, .4, z, '#dff4ff', 12, 5, .8, 7); }
    if (own >= 0 && !o.r.hit.has(own)) { floater(me.x, me.y + 2.4, me.z, `${o.r.n} step${o.r.n > 1 ? 's' : ''}: not here`, '#9dffb8', .95); play('solved', .25); }
    else { note(own < 0 ? 'Away from the stones the frost is everywhere.' : `${o.r.why}, and yours was one of them.`, 3.6); blow(f, Math.round(R.foeDamage(f.h) * .9)); } sayGoal();
  }

  // ---------------------------------------------------------------- the Mill of Sixty puts numbers on the tiles, and fire comes up under all that do not fit
  let grind_ = null;
  function grind(f) {
    const r = Riddles.mill(f.shuts > 1 ? 1 : 0, land.fieldAt(me.x, me.z)); grind_ = {f, r, t: 0, wait: 8}; land.mill(r.nums);
    // the same twelve numbers as a plan, the mill at the top, for whoever cannot see the far tiles
    grind_.figure = `<svg viewBox="0 0 102 92" style="height:92px;width:auto" role="img" aria-label="${r.nums.join(', ')}">${r.nums.map((n, e) => { const x = (e % 3) * 34 + 1, y = (3 - Math.floor(e / 3)) * 23 + 1; return `<rect x="${x}" y="${y}" width="32" height="21" rx="3" fill="#f0c890"/><text x="${x + 16}" y="${y + 16}" text-anchor="middle" font-size="16" font-weight="700" fill="#2a1420">${n}</text>`; }).join('')}</svg>`; play('page', .8); toll(.12); note(r.title, 4); sayGoal();
  }
  function stepGrind(dt) {
    const o = grind_; if (!o) return; const f = o.f; if (f.dead || !below()) { grind_ = null; land.mill?.(null); return sayGoal(); }
    o.t += dt; if (o.done) { if (o.t > o.wait + 1.1) { grind_ = null; land.mill(null); } return; }
    if (f.shut > 0) f.shut = max(f.shut, .05); land.tremble(clamp(o.t / o.wait, 0, 1)); if (o.t < o.wait) return;
    o.done = true; land.burn(o.r.hit); play('thunder', .4); me.bumped = .2; const own = land.fieldAt(me.x, me.z); for (const e of o.r.hit) { const [x, z] = land.fieldPos(e); spark(x, .4, z, '#ffb03a', 12, 5, .8, 7); }
    if (own >= 0 && !o.r.hit.has(own)) { floater(me.x, me.y + 2.4, me.z, o.r.yes(own), '#9dffb8', .95); play('solved', .25); }
    else { note(own < 0 ? 'Between the tiles the fire is everywhere.' : `${o.r.why(own)}.`, 3.6); blow(f, Math.round(R.foeDamage(f.h) * .9)); } sayGoal();
  }

  // ---------------------------------------------------------------- the seven heads of Bida: they count themselves to sleep, round and round, and one of them is left over
  function roundel(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .5); f.sink = 6 * f.rise * f.rise; spark(f.x + range(-3, 3), f.y + .3, f.z + range(-3, 3), '#f0c26a', 5, 6, .7, 7); me.bumped = .12; if (!f.rise) { f.sink = 0; f.rounds = 0; f.next = 3; } return true; }
    f.rounds ??= 0;
    if (quiz?.f !== f) {
      if (f.rounds < 3 && !quiz && f.hp > 0 && !me.down && f.hp < f.d.health * [.9, .6, .3][f.rounds]) return countOff(f);
      if (f.body.n < 7 || !f.lash) f.lash ??= 3; if ((f.lash -= dt) <= 0 && !me.down && !f.st.staggered && !f.st.stunned) { f.lash = [4.6, 4, 3.6][min(2, f.rounds)]; const i = Math.floor(Math.random() * f.body.n), damage = Math.round(R.foeDamage(f.h) * .7); mark(f, me.x, me.z, .95, damage); const b = blasts[blasts.length - 1]; b.sky = false; b.gold = true; b.ring.material.color.set('#ffb84a'); f.body.reach(i, b.x, b.z); }
      return false;
    }
    const q = quiz; f.shut = .1; f.wind = 0; f.speed = 0; f.wait = max(f.wait, 1); if (me.down) { endCount(q); return true; } q.t -= dt; q.gust = (q.gust ?? 1.3) - dt; { const dx = me.x - f.x, dz = me.z - f.z, l = hypot(dx, dz) || 1; if (q.gust > 0 && l < 11.5) { me.x += dx / l * 9 * dt; me.z += dz / l * 9 * dt; } } // a gust, so that he can see them all
    const said = `Every ${q.k === 2 ? 'second' : 'third'} one awake falls asleep, counting on from ${q.from}, round and round. Strike the last. ${Math.ceil(max(0, q.t))} seconds`; if (said !== q.said) { q.said = said; sayGoal(); }
    for (const c of q.copies) { const p = !c.gone && onScreen(c.x, f.y + 3 + c.high * .55, c.z); c.tag.hidden = !p || state !== 'play'; if (p) c.tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    if (q.t <= 0) struck(null); return true;
  }
  function countOff(f) {
    const n = f.body.n, {k, from, order, last} = Riddles.roundel(n, f.rounds++), yaw = f.yaw = atan2(f.x - me.x, f.z - me.z), copies = Array.from({length: n}, (_, i) => { const [x, z] = f.body.where(i, {x: f.x, z: f.z, yaw}), tag = nameTag(String(i + 1)); tag.classList.add('figures'); return {i, x, z, real: i + 1 === last, tag, high: 0}; });
    clearBlasts(); f.body.still = true; f.wind = 0; f.kx = f.kz = 0; quiz = {f, k, from, order, last, copies, t: [26, 24, 26][f.rounds - 1], title: `${n} heads count themselves to sleep`, hit: struck, mark: {remove() { for (const c of copies) c.tag.remove(); }}}; play('page', .7); toll(.2); note(f.rounds > 1 ? `It counts again. Head ${from} is number one, and every ${k === 2 ? 'second' : 'third'} head falls asleep. Which one stays awake?` : `Its heads count themselves to sleep: ${from} stays awake, the next one falls asleep, and so on, round and round. Strike the one that is left!`, 4.6); return true;
  }
  function endCount(q) { const {body} = q.f; body.still = false; for (let i = 0; i < 7; i++) body.sleep(i, false); q.f.shut = 0; endQuiz(); }
  /** The hero has struck a head, or they have finished counting. */
  function struck(c) {
    const q = quiz, f = q.f, end = `Asleep one after the other: ${q.order.join(', ')}. ${q.last} is left`;
    if (c && !c.real) { c.gone = true; c.tag.hidden = true; f.body.sleep(c.i, true); play('thunder', .35); me.bumped = .15; spark(c.x, f.y + 1.8, c.z, '#ffd98a', 24, 5, 1, 4); note(`Head ${c.i + 1} falls asleep ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][q.order.indexOf(c.i + 1)]}. It is not the last one.`, 4); return blow(f, Math.round(R.foeDamage(f.h) * .45)); }
    const real = q.copies.find(o => o.real); endCount(q); f.lash = 4;
    if (c) { flash(real.x, f.y + 1.8, real.z, 3, '#ffe08a', .6); spark(real.x, f.y + 1.8, real.z, '#f0b93a', 50, 7, 1.3, 7); play('solved', .5); me.bumped = .2; f.body.cut(real.i); R.foeStagger(f.h, 5); f.wait = 5; target = f; floater(real.x, f.y + 3.6, real.z, `${f.body.n} heads left`, '#9dffb8', 1.1); note(`${end}. The others sleep on. Now!`, 5); }
    else { f.wait = 1.6; note(`Time. ${end}.`, 5); blow(f, R.foeDamage(f.h)); }
  }

  // ---------------------------------------------------------------- Medusa among her statues: they all carry one sign, turned this way and that, and she carries its mirror image
  const signOf = cells => `<svg width="42" height="42" viewBox="-.3 -.3 4.6 4.6" aria-hidden="true"><g transform="translate(${2 - (1 + max(...cells.map(c => c[0]))) / 2} ${2 - (1 + max(...cells.map(c => c[1]))) / 2})" fill="#e2382a" stroke="#0f1c56" stroke-width=".12">${cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('')}</g></svg>`;
  function stare(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .5); f.sink = 6 * f.rise * f.rise; spark(f.x + range(-2, 2), f.y + .3, f.z + range(-2, 2), '#d8d0bf', 4, 5, .7, 7); me.bumped = .1; if (!f.rise) { f.sink = 0; f.rounds = 0; } return true; }
    f.rounds ??= 0;
    if (quiz?.f !== f) {
      if (f.rounds < 3 && !quiz && f.hp > 0 && !me.down && f.hp < f.d.health * [.88, .6, .3][f.rounds]) return hide(f);
      f.look ??= 4; if ((f.look -= dt) <= 0 && !me.down && !f.st.staggered && !f.st.stunned) { f.look = [5, 4.4, 4][min(2, f.rounds)]; mark(f, me.x, me.z, .95, Math.round(R.foeDamage(f.h) * .7)); const b = blasts[blasts.length - 1]; b.sky = false; b.gold = true; b.ring.material.color.set('#c8ffb0'); }
      return false;
    }
    const q = quiz; f.shut = .1; f.wind = 0; f.speed = 0; f.wait = max(f.wait, 1); if (me.down) { unhide(q); return true; } q.t -= dt; { const [X, Z] = land.SPRING, dx = me.x - X, dz = me.z - Z, l = hypot(dx, dz); if (l > 12) { me.x = X + dx / l * 12; me.z = Z + dz / l * 12; } } // the thread holds
    const said = `All the same sign, only turned. One is mirrored: strike it. ${Math.ceil(max(0, q.t))} seconds`; if (said !== q.said) { q.said = said; sayGoal(); }
    for (const c of q.copies) { const p = !c.gone && onScreen(c.x, ground(c.x, c.z) + 3.9 + c.high * 1.35, c.z); c.tag.hidden = !p || state !== 'play'; if (p) c.tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
    if (q.t <= 0) reveal(null); return true;
  }
  function hide(f) {
    const list = Riddles.signs(f.rounds++), n = list.length, [X, Z] = land.SPRING, a = hypot(me.x - X, me.z - Z) > 1 ? atan2(Z - me.z, X - me.x) : atan2(-cos(cam.yaw), -sin(cam.yaw)), mid = [X + cos(a) * 4, Z + sin(a) * 4]; if (steed) climbDown(true);
    flash(me.x, me.y + 1, me.z, 1.6, '#ff8a7a', .3); me.x = X - cos(a) * 6.6; me.z = Z - sin(a) * 6.6; me.y = ground(me.x, me.z); me.yaw = cam.yaw = atan2(-cos(a), -sin(a)); cam.pitch = .12; flash(me.x, me.y + 1, me.z, 1.6, '#ff8a7a', .3); // she pulls at the thread
    const copies = list.map((s, i) => { const u = (i - (n - 1) / 2) * 2.15, back = i % 2 ? 1.5 : -.5, x = mid[0] - sin(a) * u + cos(a) * back, z = mid[1] + cos(a) * u + sin(a) * back, tag = nameTag(''); tag.classList.add('figures', 'sign'); tag.firstChild.innerHTML = signOf(s.cells); return {...s, x, z, yaw: atan2(cos(a), sin(a)), tag, high: i % 2}; });
    clearBlasts(); Object.assign(f, {under: {}, sink: 30, wind: 0, kx: 0, kz: 0}); target = null; quiz = {f, copies, t: [24, 26, 30][f.rounds - 1], title: 'Which of them is alive?', hit: reveal, mark: {remove() { for (const c of copies) c.tag.remove(); }}}; land.copies(copies); for (const c of copies) flash(c.x, ground(c.x, c.z) + 1.6, c.z, 2, '#e8ffd8', .5); play('page', .7); toll(.2);
    note(f.rounds > 1 ? `She pulls at the thread, and hides among ${n - 1} statues` : 'She pulls at the thread, and hides among statues of herself. In a mirror, left is right!', 2.6); return true;
  }
  function unhide(q) { const f = q.f, c = q.copies.find(c => c.real); Object.assign(f, {under: null, sink: 0, shut: 0, x: c.x, z: c.z, y: ground(c.x, c.z)}); f.yaw = atan2(f.x - me.x, f.z - me.z); land.copies(null); endQuiz(); return c; }
  /** The hero has struck one of the statues, or none in time. */
  function reveal(c) {
    const q = quiz, f = q.f; if (c && !c.real) { c.gone = true; c.tag.hidden = true; land.copies(q.copies); play('thunder', .35); me.bumped = .15; spark(c.x, ground(c.x, c.z) + 1.6, c.z, '#e6dfd0', 40, 6, 1.1, 7); note('Only stone. Its sign can be turned until it looks like the others.', 4); return blow(f, Math.round(R.foeDamage(f.h) * .45)); }
    const real = unhide(q); f.look = 4; flash(real.x, f.y + 1.8, real.z, 3, '#e8ffd8', .6);
    if (c) { spark(real.x, f.y + 1.8, real.z, '#ffe08a', 50, 7, 1.3, 5); play('solved', .5); me.bumped = .2; R.foeStagger(f.h, 5); f.wait = 5; target = f; floater(real.x, f.y + 4.4, real.z, 'found', '#9dffb8', 1.2); note('That one cannot be turned into the others, only mirrored. She has seen herself. Now!', 5); }
    else { f.wait = 1.6; note('Time. She was the one with the mirrored sign.', 5); blow(f, R.foeDamage(f.h)); }
  }

  // ---------------------------------------------------------------- the Hessian hides his head under one of his pumpkins, and never opens the right one. The chances are real: nobody helps them along
  const ROWS = [3, 5, 8], COUNTED = {3: 'three', 5: 'five', 8: 'eight'};
  const by_ = p => hypot(p.x - me.x, p.z - me.z);
  function hollow(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .5); const [x, z] = land.SPRING, [a, b] = land.BRIDGE, k = 1 - f.rise; f.sink = 0; f.x = a + (x - a) * k; f.z = b + (z - b) * k; f.y = ground(f.x, f.z); f.yaw = atan2(a - x, b - z); f.speed = 8; spark(f.x, f.y + .2, f.z, '#d9b070', 2, 2, .6, 3); if (!f.rise) { f.tricks = 0; play('thunder', .6); me.bumped = .3; flash(f.x, f.y + 2, f.z, 3, '#ffb04a', .5); } return true; }
    f.tricks ??= 0; if (f.clear > 0 && (f.clear -= dt) <= 0) land.patch(null); const P = f.patch, [X, Z] = land.SPRING;
    if (!P) {
      if (f.tricks > 2 || f.clear > 0 || f.hp <= 0 || me.down || f.hp >= f.d.health * [.9, .6, .3][f.tricks]) return false;
      const n = ROWS[f.tricks++], a0 = atan2(me.z - Z, me.x - X), gap_ = [.8, .62, .5][f.tricks - 1]; f.patch = {n, t: 9, stage: 'pick', stay: 0, head: Math.floor(Math.random() * n), list: Array.from({length: n}, (_, i) => { const a = a0 + (i - (n - 1) / 2) * gap_; return {x: X + cos(a) * 7, z: Z + sin(a) * 7, look: [X + cos(a) * 20, Z + sin(a) * 20]}; })};
      f.wind = 0; quiz = {f, title: `One head, ${COUNTED[n]} pumpkins:`, said: 'Stand by one of them'}; land.patch(f.patch.list); for (const p of f.patch.list) flash(p.x, ground(p.x, p.z) + .8, p.z, 1.2, '#ffb04a', .4); sayGoal(); play('page', .7); toll(.15); note(f.tricks > 1 ? `He hides his head again, under one of ${COUNTED[n]} pumpkins. Stand by one!` : 'He puts down three pumpkins, and his head is under one of them. Stand by the one that you believe in!', 5); return true;
    }
    f.shut = 1; f.wind = 0; f.wait = max(f.wait, 1); if (me.down) { f.patch = null; f.shut = 0; land.patch(null); quiz = null; sayGoal(); return false; }
    const go = min(1, dt * 3), dx = X - f.x, dz = Z - f.z; f.speed = hypot(dx, dz) > .4 ? 5 : 0; f.x += dx * go; f.z += dz * go; f.y = ground(f.x, f.z); f.yaw += turn(f.yaw, atan2(f.x - me.x, f.z - me.z)) * min(1, dt * 4); P.t -= dt;
    for (const p of P.list) if (!p.open) { const l = by_(p); if (l < 1 && l > .01) { me.x = p.x + (me.x - p.x) / l; me.z = p.z + (me.z - p.z) / l; } }
    const say = s => { if (quiz && quiz.said !== s) { quiz.said = s; sayGoal(); } }, by = by_, closest = l => l.reduce((a, b) => by(b) < by(a) ? b : a);
    if (P.stage === 'pick') {
      say(`Stand by one of them. ${Math.ceil(P.t)} seconds`); const c = closest(P.list); if (by(c) < 1.9) { P.stay = P.at === c ? P.stay + dt : 0; P.at = c; } else P.stay = 0;
      if (P.stay > .7 || P.t <= 0) { P.mine = c; c.mine = true; const h = P.list[P.head]; P.other = h === c ? pick(P.list.filter(p => p !== c)) : h; P.shut = mixed(P.list.filter(p => p !== c && p !== P.other)); P.stage = 'open'; P.t = .5; play('cast', .3); land.patch(P.list); say('He breaks the empty ones'); note(`That one is yours. Now he breaks ${P.n === 3 ? 'an empty one' : P.n - 2 + ' empty ones'}. He knows which are empty.`, 3.4); }
    } else if (P.stage === 'open') {
      if (P.t <= 0) { const p = P.shut.shift(); if (p) { p.open = true; P.t = .38; spark(p.x, ground(p.x, p.z) + .8, p.z, '#ff9a3a', 22, 5, .8, 6); play('hit', .4); land.patch(P.list); } else { P.other.other = true; P.stage = 'choose'; P.t = 7; P.stay = 0; land.patch(P.list); play('parry', .3); note('Two are left. Stay with yours, or go to the other one?', 4); } }
    } else {
      say(`Stay with yours, or go to the other one? ${Math.ceil(P.t)}`); P.stay = by(P.other) < 1.9 ? P.stay + dt : 0; if (P.t > 0 && P.stay < 1.1) return true;
      const own = closest([P.mine, P.other]), moved = own === P.other, h = P.list[P.head], won = own === h, often = `${P.n - 1} times in ${P.n}`; h.head = true; for (const p of P.list) if (p !== h) p.open = true; h.open = true; land.patch(P.list); flash(h.x, ground(h.x, h.z) + 1, h.z, 2, '#ffe9a0', .6); f.patch = null; f.shut = 0; f.clear = 3; quiz = null; sayGoal();
      if (won) { R.foeStagger(f.h, 5); f.wait = 5; play('solved', .5); note(moved ? `Found! The other one has it ${often}. He is looking for it. Now!` : `Found, and that was luck: staying finds it only once in ${P.n}. Now!`, 4); }
      else if (moved) { play('fizzle', .4); f.wait = 1.6; note(`Rightly chosen and badly lucky. Changing finds it ${often}, and this was the other time.`, 4.5); }
      else { note(`Your first guess is right only once in ${P.n}. He never breaks the one with the head, so the other one has it ${often}.`, 5); f.wait = 1.4; blow(f, R.foeDamage(f.h)); }
    }
    return true;
  }

  // ---------------------------------------------------------------- the dragon of the Harz breathes rings of fire. A prime cannot be broken, so one jumps over it; anything else falls apart when one rolls through
  let rings_ = [];
  const factor = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return 0; };
  const FIRES = [[[5, 7, 11, 13, 17, 19, 23], [4, 6, 9, 12, 15, 21, 25]], [[29, 31, 37, 41, 43, 47], [27, 33, 35, 39, 49, 51]], [[53, 59, 61, 67, 71, 73, 79, 83, 89, 97], [57, 63, 69, 77, 81, 87, 91, 93]]];
  const fireGeo = (() => { const g = new T.CylinderGeometry(1, 1, 1.15, 72, 1, true), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) c.push(...(p.getY(i) > 0 ? [.9, .16, .04] : [1, .82, .3])); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })();
  function clearRings() { for (const o of rings_) { scene.remove(o.mesh, o.tag); o.mesh.material.dispose(); o.tag.material.map.dispose(); o.tag.material.dispose(); } rings_ = []; }
  function ringOf(f, n) {
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.fillStyle = 'rgba(60,10,6,.88)'; g.beginPath(); g.arc(80, 80, 76, 0, 7); g.fill(); g.strokeStyle = '#ffd35a'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#fff6d8'; g.font = 'bold 88px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 80, 86);
    const mesh = new T.Mesh(fireGeo, new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, fog: false})), tag = new T.Sprite(new T.SpriteMaterial({map: new T.CanvasTexture(c), depthTest: false, depthWrite: false, transparent: true, fog: false})); mesh.renderOrder = 3; tag.renderOrder = 6; tag.scale.setScalar(1.5); scene.add(mesh, tag); rings_.push({f, n, d: factor(n), r: 1.4, x: f.x, z: f.z, mesh, tag}); play('cast', .4); flash(f.x, f.y + 3.4, f.z, 2.6, '#ff9a3a', .4); me.bumped = max(me.bumped, .1);
  }
  function exhale(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .45); f.sink = -15 * f.rise * f.rise; f.speed = 0; if (!f.rise) { f.sink = 0; f.puffs = 0; play('thunder', .7); me.bumped = .4; flash(f.x, f.y + 1, f.z, 4, '#ffe6d8', .5); spark(f.x, f.y + .4, f.z, '#ffffff', 60, 8, 1, 6); } return true; }
    f.puffs ??= 0; const B = f.breath;
    if (!B) { if (f.puffs < 3 && f.hp > 0 && !me.down && f.hp < f.d.health * [.9, .6, .3][f.puffs]) { const S_ = FIRES[f.puffs], n = 3 + f.puffs, list = []; while (list.length < n) { const k = list.length ? pick(pick(S_)) : pick(S_[f.puffs % 2]); if (!list.includes(k)) list.push(k); } if (list.every(k => factor(k)) || list.every(k => !factor(k))) list[n - 1] = pick(S_[factor(list[0]) ? 0 : 1]); f.puffs++; f.breath = {list, t: 1.5, hurt: 0, sent: 0}; f.wind = 0; quiz = {f, title: 'Rings of fire:', said: 'Jump over a prime. Roll through any other number'}; sayGoal(); note(f.puffs > 1 ? 'It breathes in again. Jump over the primes, roll through the others!' : 'It folds its wings and breathes in. A prime cannot be broken: jump over it. Every other number falls apart when you roll through it!', f.puffs > 1 ? 3 : 6); play('thunder', .5); return true; } return false; }
    f.shut = 1; f.wind = 0; f.speed = 0; f.wait = max(f.wait, 1); B.t -= dt; if (me.up > .3) B.up = clock; if (me.roll > 0) B.rolled = clock; f.yaw += turn(f.yaw, atan2(f.x - me.x, f.z - me.z)) * min(1, dt * 3);
    if (B.late && me.roll <= 0 && (B.late.t -= dt) <= 0) { const n = B.late.n; B.late = null; blow(f, Math.round(R.foeDamage(f.h) * .8)); B.hurt++; note(`${n} is a prime. It has no parts to roll between. Jump!`, 2.4); }
    if (B.sent < B.list.length && B.t <= 0) { ringOf(f, B.list[B.sent++]); B.t = [2.1, 1.9, 1.75][f.puffs - 1]; }
    let nearest = null;
    for (const o of rings_) {
      const d = hypot(me.x - o.x, me.z - o.z), was = o.r; o.r += 7 * dt; const y = ground(o.x + (me.x - o.x) / (d || 1) * min(o.r, d), o.z + (me.z - o.z) / (d || 1) * min(o.r, d)); o.mesh.scale.set(o.r, 1 + .15 * sin(clock * 17), o.r); o.mesh.rotation.y = clock * .8; o.mesh.position.set(o.x, y + .5, o.z); o.mesh.material.opacity = .85 * clamp((21 - o.r) / 4, 0, 1); const s = 1 / (d || 1); o.tag.position.set(o.x + (me.x - o.x) * s * o.r, y + 1.95, o.z + (me.z - o.z) * s * o.r); o.tag.visible = !o.past; if (!o.past && (!nearest || o.r > nearest.r)) nearest = o;
      if (!o.past && was < d && o.r >= d) { o.past = true; const over = clock - (B.up ?? -9) < .15, through = clock - (B.rolled ?? -9) < .35; 
        if (o.d ? through : over) { floater(me.x, me.y + 2.5, me.z, o.d ? `${o.n} = ${o.d} × ${o.n / o.d}` : `${o.n} is prime`, '#9dffb8', 1); play('solved', .2); if (o.d) { o.gone = true; for (let i = 0; i < 6; i++) spark(o.x + cos(i * PI / 3) * o.r, me.y + .6, o.z + sin(i * PI / 3) * o.r, '#ffb02e', 8, 3, .6, 5); } }
        else if (!me.down) { if (!o.d && through) B.late = {n: o.n, t: .25}; else { B.hurt++; blow(f, Math.round(R.foeDamage(f.h) * .8)); note(o.d ? `${o.n} is ${o.d} times ${o.n / o.d}, and falls apart. Roll through it!` : `${o.n} is a prime. Jump over it!`, 2.4); } spark(me.x, me.y + 1, me.z, '#ff8a2b', 14, 4, .6, 4); } }
    }
    for (const o of rings_) if (o.gone || o.r > 21) { scene.remove(o.mesh, o.tag); o.mesh.material.dispose(); o.tag.material.map.dispose(); o.tag.material.dispose(); o.gone = true; } rings_ = rings_.filter(o => !o.gone);
    const said = nearest ? `${nearest.n}. ${B.list.length - B.sent + rings_.filter(o => !o.past).length} to come` : 'Jump over a prime. Roll through any other number'; if (quiz && quiz.said !== said) { quiz.said = said; sayGoal(); }
    if (me.down || (B.sent === B.list.length && !B.late && rings_.every(o => o.past))) { f.breath = null; f.shut = 0; if (quiz?.f === f) { quiz = null; sayGoal(); } if (me.down) clearRings(); else if (!B.hurt) { R.foeStagger(f.h, 5); f.wait = 5; play('solved', .5); note('Every ring was right. It is out of breath. Now!', 3); } else note('It has to breathe in again. Now!', 2.5); }
    return true;
  }

  // ---------------------------------------------------------------- Apep swallows the light, and has to be given an exact part of it back
  const gcd = (a, b) => b ? gcd(b, a % b) : a, part = n => { const k = gcd(n, 64) || 64; return n ? `${n / k}/${64 / k}` : '0'; }, worth = b => 32 >> b.n, burning = () => land.bowls.filter(b => b.lit).reduce((s, b) => s + worth(b), 0);
  function swallow(f, dt) {
    if (f.rise > 0) { f.rise = max(0, f.rise - dt * .5); f.sink = 6 * f.rise * f.rise; spark(f.x + range(-3, 3), f.y + .3, f.z + range(-3, 3), '#d8b071', 5, 6, .7, 7); me.bumped = .12; if (!f.rise) { f.sink = 0; f.meals = 0; f.lunge = 3; } return true; }
    const D = f.dark;
    if (!D) { if (f.meals < 3 && f.hp > 0 && f.hp < f.d.health * [.88, .6, .32][f.meals]) dusk(f); else { lunges(f, dt, 6.5); return false; } return true; }
    f.shut = 1; f.wind = 0; f.wait = max(f.wait, 1); D.t += dt; lunges(f, dt, [3.6, 3.2, 2.9][f.meals - 1]); let touched = null;
    for (const b of land.bowls) { const at = hypot(me.x - b.x, me.z - b.z) < 1.9; if (at && !b.at && !me.down) touched = b; b.at = at; }
    if (touched) { const b = touched; b.set(!b.lit); flash(b.x, ground(b.x, b.z) + 1.6, b.z, b.lit ? 2 : 1, b.lit ? '#ffb04a' : '#8a7ab4', .4); play(b.lit ? 'cast' : 'fizzle', .4); D.sum = burning(); const say = land.bowls.filter(o => o.lit).sort((p, q) => p.n - q.n).map(o => part(worth(o))).join(' + '); floater(b.x, ground(b.x, b.z) + 2.6, b.z, D.sum ? `${say}${say.includes('+') ? ' = ' + part(D.sum) : ''}` : 'dark', D.sum === D.want ? '#9dffb8' : D.sum > D.want ? '#ff9a8a' : '#ffe08a', .9); if (D.sum > D.want) note(`That is more than ${part(D.want)}. Go back to a bowl and put it out!`, 3); quiz.said = `Light ${part(D.want)} of the sun. Now it is ${part(D.sum)}`; sayGoal(); }
    if (D.sum === D.want || D.t > 45) {
      const won = D.sum === D.want; f.dark = null; f.shut = 0; quiz = null; sayGoal(); for (const b of land.bowls) { b.set(true); if (won) flash(b.x, ground(b.x, b.z) + 1.6, b.z, 2.4, '#ffe08a', .5); } me.bumped = .3; play('thunder', .5); f.lunge = 5;
      if (won) { for (const b of land.bowls) tube(new T.Vector3(b.x, ground(b.x, b.z) + 1.6, b.z), new T.Vector3(f.x, f.y + 2.4, f.z), .12, '#ffd98a', .5); R.foeStagger(f.h, 5); f.wait = 5; play('solved', .5); note(`Exactly ${part(D.want)}. It chokes on the light. Now!`, 4); } else note('It opens its mouth for more light. Now!', 3);
    }
    return true;
  }
  /** All the bowls go out. The book asks for two of them, and later for three. */
  function dusk(f) {
    f.meals++; const names = [0, 1, 2, 3, 4, 5], n = f.meals > 1 ? 3 : 2, from = f.meals > 2 ? names : names.slice(0, f.meals > 1 ? 5 : 4); let some; do { some = [...from].sort(() => Math.random() - .5).slice(0, n); } while (some.every((b, i) => i === 0 || abs(b - some[i - 1]) === 1) && n === 3 && Math.random() < .5); const want = some.reduce((s, b) => s + (32 >> b), 0);
    for (const b of land.bowls) { b.set(false); b.at = hypot(me.x - b.x, me.z - b.z) < 1.9; } f.dark = {t: 0, want, sum: 0}; f.wind = 0; f.lunge = 2.6; play('thunder', .7); me.bumped = .3; flash(f.x, f.y + 2.6, f.z, 6, '#5a3a9a', .7); quiz = {f, feast: true, said: `Light ${part(want)} of the sun`}; note(`It swallows the light. Nothing gets through in the dark. Light exactly ${part(want)} of the sun: run to a bowl and it burns!`, 7); sayGoal();
  }
  function lunges(f, dt, every) { f.lunge -= dt; if (f.lunge > 0 || me.down || (!f.dark && (f.st.staggered || f.st.stunned))) return; f.lunge = every; mark(f, me.x, me.z, 1.05, Math.round(R.foeDamage(f.h) * .7)); Object.assign(blasts[blasts.length - 1], {sky: false, night: true}); blasts[blasts.length - 1].ring.material.color.set('#c07aff'); }

  let heads = [];
  /** One after the other the heads choose the place where the hero is just then, and a second later they are there. */
  function stepHeads(dt) {
    for (const h of heads) { h.left -= dt; if (h.left > 0) continue; h.gone = true; const f = h.f; if (f.dead || f.asleep.has(h.head) || f.dozing > 0) continue; mark(f, me.x, me.z, .95, h.damage); Object.assign(blasts[blasts.length - 1], {head: h.head, sky: false}); blasts[blasts.length - 1].ring.material.color.set('#ff8a5a'); }
    heads = heads.filter(h => !h.gone);
  }
  function bitten(b) {
    const f = b.f, v = land.smash?.(b.x, b.z); if (!v || f.dead) return; const y = ground(v.x, v.z); spark(v.x, y + .8, v.z, '#fff0cf', 40, 6, 1, 8); flash(v.x, y + .6, v.z, 2.4, '#fff0cf', .5); play('parry', .5);
    f.asleep.add(b.head); f.body.sleep(b.head, true); if (f.shut > 0) { f.shut = 0; note('It drinks. The wall has a gap. Now!', 2.5); } R.foeStagger(f.h, 2.4); const n = f.asleep.size; floater(v.x, y + 2, v.z, n === 1 ? 'one head is asleep' : `${n} heads are asleep`, '#9dffb8', .95);
    if (land.vats.every(v => !v.full)) { f.dozing = 9; R.foeStagger(f.h, 9); note(n === 8 ? 'All eight are asleep. The miller was right. Now!' : 'The barrels are empty, and it can hardly stand. Now!', 4); play('solved', .5); }
  }

  /** The winged dragon climbs into the clouds twice. From there it throws lightning at the place where the hero is going to be, and then itself. */
  function soar(f, dt) {
    f.climbs ??= 0; const u = f.under;
    if (!u) { if (f.climbs < 2 && f.hp > 0 && f.hp < f.d.health * (f.climbs ? .34 : .67)) { f.climbs++; f.wind = 0; f.under = {t: 0, x: f.x, z: f.z, bolts: 0}; note('It climbs into the clouds. Do not run in a straight line!', 3); play('thunder', .5); if (target === f) target = null; return true; } return false; }
    u.t += dt; f.wind = 0; f.speed = 0; const last = 5.2, fall = 1.2;
    if (u.t < 1.3) f.sink = -16 * (u.t / 1.3) ** 2;
    else if (u.t < last) { f.sink = -16; f.x = u.x + cos(u.t * 1.6) * 9; f.z = u.z + sin(u.t * 1.6) * 7; f.yaw = -u.t * 1.6 + PI; land.keep(f);
      if (u.t > 1.6 + u.bolts * .5 && u.bolts < 7) { u.bolts++; const v = me.roll > 0 ? 6 : me.speed, o = {x: me.x - sin(me.yaw) * v * .75, z: me.z - cos(me.yaw) * v * .75, d: f.d}; land.keep(o); mark(f, o.x, o.z, .85, Math.round(R.foeDamage(f.h) * .7)); } }
    else if (u.t < last + fall) { if (!u.set) { u.set = true; const o = {x: me.x, z: me.z, d: f.d}; if (u.from) { o.x = u.x; o.z = u.z; } land.keep(o); f.x = o.x; f.z = o.z; f.yaw = atan2(f.x - me.x, f.z - me.z); f.body.jump(); } const k = (u.t - last) / fall; f.sink = -16 * (1 - k * k); f.telling = max(.01, k); }
    else { if (!target) { target = f; } f.under = null; f.telling = 0; f.sink = 0; f.wait = 2.4; f.kx = f.kz = 0; flash(f.x, f.y + 1, f.z, 4.6, '#dfe6ff', .6); play('thunder', .8); me.bumped = .4; if (hypot(me.x - f.x, me.z - f.z) < DEEP && me.up < 1.1) blow(f, R.foeDamage(f.h)); }
    f.y = ground(f.x, f.z); return true;
  }
  /** At each third the iron shutters close: nothing gets through while it sums as fast as it can. */
  function shutters(f, dt) {
    const E = ENGINES[f.d.id];
    f.shuts ??= 0; if (f.shut > 0) { f.wind = 0; f.wait = 1.2; if ((f.shut -= dt) <= 0) { note(E.open, 2); play('parry', .4); } else if ((f.again -= dt) <= 0) { f.again = E.every; E.work(f); } return; }
    if (f.shuts < 2 && f.hp > 0 && f.hp < f.d.health * (f.shuts ? .34 : .67)) { f.shuts++; f.shut = E.lasts; f.again = .5; f.wind = 0; play('thunder', .35); flash(f.x - 1.5, 2, f.z, 3, '#cfe3ff', .5); note(E.shut, 4); }
  }
  function stepBlasts(dt) {
    for (const b of blasts) {
      b.left -= dt; if (b.f.dead) b.left = -9; const k = clamp(1 - b.left / .95, 0, 1); b.ring.visible = b.left < .95 && b.left > -5; b.ring.scale.setScalar(WIDE * (1.5 - .5 * k)); b.ring.material.opacity = .25 + .7 * k; if (b.left < .95 && !b.said) { b.said = true; if (b.left > -5 && b.term) floater(b.x, ground(b.x, b.z) + 1.4, b.z, b.term, '#ffe08a', 1.25); }
      if (b.head !== undefined && !b.sent && b.left < .42 && !b.f.dead) { b.sent = true; b.f.body.reach(b.head, b.x, b.z); }
      if (b.left <= 0 && b.left > -5) { const y = ground(b.x, b.z); if (b.head !== undefined) bitten(b); flash(b.x, y + .6, b.z, WIDE, b.sky ? '#8fa6ff' : b.night ? '#a45aff' : '#ff8a2b', .45); if (b.sky) { bolt(new T.Vector3(b.x + range(-2, 2), 17, b.z + range(-2, 2)), new T.Vector3(b.x, y, b.z), '#cfd8ff', .13); play('thunder', .22); } else if (b.night) { spark(b.x, y + .3, b.z, '#d8b071', 14, 5, .7, 9); tube(new T.Vector3(b.f.x, b.f.y + 2.6, b.f.z), new T.Vector3(b.x, y + .2, b.z), .22, '#a45aff', .35); me.bumped = max(me.bumped, .1); play('hit', .35); } else if (b.head !== undefined) { spark(b.x, y + .3, b.z, '#9a8a72', 14, 5, .7, 9); me.bumped = max(me.bumped, .12); play('hit', .35); } else { tube(new T.Vector3(b.x, y + 8, b.z), new T.Vector3(b.x, y, b.z), .35, '#ffb02e', .35); play('hit', .3); } if (hypot(me.x - b.x, me.z - b.z) < WIDE && me.up < 1.1) blow(b.f, b.damage); }
    }
    for (const b of blasts) if (b.left <= 0) scene.remove(b.ring); blasts = blasts.filter(b => b.left > 0);
  }
  const DEEP = 3.8; // the ring she comes up in
  function drawFoe(f, dt, real) {
    const b = f.body, tele = f.wind > 0 ? 1 - f.wind / f.d.windup : 0, s = f.st;
    if (f.dead) { f.dead += real; const k = max(0, 1 - f.dead / .7); b.root.scale.multiplyScalar(.93); b.root.position.y += real * .6; b.skin.emissive.set('#fff1c8').multiplyScalar(1 - k); if (b.loose) b.loose.visible = f.dead < .35; f.mark.hidden = true; f.ring.visible = false; return; }
    b.root.position.set(f.x, f.y - (f.sink || 0), f.z); b.root.rotation.y = f.yaw; b.root.visible = !(f.sink > 20); if (b.loose) b.loose.visible = b.root.visible && !f.bare; b.root.rotation.z = !f.d.speed ? 0 : s.dizzy ? .3 * sin(clock * 5) : s.staggered ? .16 : 0;
    b.update(dt, clock + f.h, f.speed, tele, f, ground); b.close?.(f.shut > 0);
    const e = b.skin.emissive; e.set('#000');
    if (f.shut > 0) e.set('#1a2230'); else if (tele > 0) e.set('#ff2208').multiplyScalar(tele * .75); else if (s.stunned) e.set('#4a3cff'); else if (s.burning) e.set(f.d.boss ? '#4a1500' : '#b53400'); else if (s.chilled) e.set('#1c6fae'); else if (s.afraid) e.set('#666a88'); else if (s.dizzy) e.set('#1b6b3a'); else if (s.exposed) e.set('#7a6a20'); else if (s.staggered) e.set('#5a5210');
    if (s.burning && Math.random() < real * 14) spark(f.x + range(-.3, .3), f.y + range(.3, 1.4), f.z + range(-.3, .3), '#ff8a2b', 1, .5, .6, -2);
    if (s.stunned || s.dizzy) { const a = clock * 6 + f.h; spark(f.x + cos(a) * .4, f.y + 2 * b.root.scale.x, f.z + sin(a) * .4, s.stunned ? '#a99bff' : '#9dffb8', 1, .1, .25); }
    f.ring.visible = tele > 0 && f.d.range <= 400; if (f.ring.visible) { const r = f.d.range / 100 + b.radius + .6; f.ring.position.set(f.x, max(f.y, land.water ?? -9) + .1, f.z); f.ring.scale.setScalar(r); f.ring.material.opacity = .25 + tele * .7; }
    if (f.telling) { f.ring.visible = true; f.ring.position.set(f.x, max(f.y, land.water ?? -9) + .12, f.z); f.ring.scale.setScalar(DEEP); f.ring.material.opacity = .45 + .5 * abs(sin(f.telling * 12)); }
    const near = !f.under && hypot(f.x - me.x, f.z - me.z) < 32 && (f.hunt || f === target) && state !== 'title', at = near && onScreen(f.x, f.y + (b.tall || (f.d.boss && b.loose ? 4.6 : 2.25)) * b.root.scale.x, f.z);
    if (f.mark.hidden !== !at) f.mark.hidden = !at;
    if (at) {
      f.mark.style.transform = `translate(${at[0].toFixed(1)}px,${(at[1] - 46).toFixed(1)}px)`; words(f.mark.children[0], tele > 0 ? '!' : ''); f.mark.classList.toggle('enigma', s.enigma);
      f.mark.children[1].firstChild.style.transform = `scaleX(${f.hp / f.d.health})`; words(f.mark.children[2], s.stunned ? 'stunned' : s.dizzy ? 'dizzy' : s.afraid ? 'afraid' : '');
    }
  }
  function strike(f) {
    if (ENGINES[f.d.id] && (f.sums = (f.sums ?? -1) + 1) % 3 < 2) return ENGINES[f.d.id].work(f);
    const fx_ = -sin(f.yaw), fz = -cos(f.yaw), who = f.prey || me;
    if (R.goesWide(f.h)) { flash(f.x + fx_ * 1.5 + fz * 1.2, f.y + 1, f.z + fz * 1.5 - fx_ * 1.2, .8, color(f.d.element), .3); floater(f.x, f.y + 2, f.z, 'misses', '#9dffb8', .8); return; }
    if (f.d.range > 400) {
      const x = f.x + fx_ * (f.body.radius + .4), z = f.z + fz * (f.body.radius + .4), y = f.y + 1.2, dx = who.x - x, dy = who === me ? me.y + me.up + me.sit * .6 + 1 - y : ground(who.x, who.z) + 1 - y, dz = who.z - z, l = hypot(dx, dy, dz);
      shoot({hostile: f, damage: R.foeDamage(f.h), x, y, z, vx: dx / l * 15, vy: dy / l * 15, vz: dz / l * 15, color: color(f.d.element), size: .24}); return;
    }
    if (who !== me) { if (hypot(who.x - f.x, who.z - f.z) < f.d.range / 100 + f.body.radius + .6) hurt(who, 17); return; }
    if (hypot(me.x - f.x, me.z - f.z) < f.d.range / 100 + f.body.radius + .6 && me.up < 1.1) blow(f, R.foeDamage(f.h));
  }
  function blow(f, damage) {
    if (me.down) return;
    const r = R.blow(f.dead ? 0 : f.h, damage), y = me.y + 1.5;
    if (r === 1) floater(me.x, y + .6, me.z, 'dodged', '#bfe6ff', .85);
    if (r === 2) { flash(me.x + (f.x - me.x) * .2, y, me.z + (f.z - me.z) * .2, 1.6, '#bfe6ff'); play('parry'); floater(me.x, y + .6, me.z, 'parried!', '#fff', 1.1); f.wind = 0; }
    if (r === 3) { play('parry', .25); floater(me.x, y + .4, me.z, 'blocked', '#bfe6ff', .85); }
    if (r === 4 && lesson) lesson.hurt += damage;
    if (r === 4) { play('hit', .7); floater(me.x, y + .4, me.z, '-' + damage, '#ff8a7a', 1.1); me.bumped = .35; spark(me.x, y, me.z, '#ff5a4a', 12, 3, .4, 4); navigator.vibrate?.(40); }
    if (r === 5) { flash(me.x, y, me.z, 4, '#ffd98a'); note('That should have been the end. The blessing is spent.'); }
    if (r === 6) { me.down = 3.2; play('fizzle'); note('Everything goes dark.'); closeBook(); release(); $('dark').style.opacity = 1; }
  }

  // ================================================================ spells
  /** How high a creature reaches, and where the middle of the view meets the world: on a creature, if one is there, or else on the ground. */
  const tall = f => (f.body.tall || (f.d.boss && f.body.loose ? 4.6 : 2.25)) * f.body.root.scale.x, REACHES = 45, V = new T.Vector3();
  function sight() {
    const c = camera.position, d = camera.getWorldDirection(V), flat = hypot(d.x, d.z) || 1e-6, from = hypot(me.x - c.x, me.z - c.z) + .4; let t = REACHES + from, foe = null;
    for (const f of foes) {
      if (f.dead || f.under || f.rise > 0) continue; const low = f.y - (f.sink || 0), high = low + tall(f) + .25, r = f.body.radius + .3;
      for (const [x, z] of spot(f)) { const k = ((x - c.x) * d.x + (z - c.z) * d.z) / flat, off = abs((x - c.x) * d.z - (z - c.z) * d.x) / flat; if (off > r || k < from) continue; const near = (k - Math.sqrt(r * r - off * off)) / flat, far = k / flat, a = c.y + d.y * near, b = c.y + d.y * far; if (max(a, b) < low - .2 || min(a, b) > high) continue; if (far < t) { t = far; foe = f; } }
    }
    if (!foe) for (let k = from; k < t; k += .5) { const x = c.x + d.x * k, z = c.z + d.z * k; if (c.y + d.y * k < ground(x, z)) { t = k; break; } }
    return {x: c.x + d.x * t, y: c.y + d.y * t, z: c.z + d.z * t, foe};
  }
  /** Turns the view once towards a point in the world. It does not follow what stands there. */
  function lookTo(x, y, z) { for (let i = 0; i < 9; i++) { const e = eye(cam.yaw, cam.pitch, cam.far), a = atan2(e.x - e.lx, e.z - e.lz), b = atan2(e.x - x, e.z - z), p = (e.y - e.ly) / hypot(e.x - e.lx, e.z - e.lz), q = (e.y - y) / (hypot(e.x - x, e.z - z) || 1); cam.yaw += turn(a, b); cam.pitch = clamp(cam.pitch + (q - p) * .8, -.45, .9); } }
  const canAct = () => state === 'play' && !me.down && F(0) > 0;
  function cast(i) {
    if (!canAct() || me.roll > 0 || me.lock > 0) return;
    if (i === 4) return punch();
    if (reeling) { floater(me.x, me.y + 2.1, me.z, 'out of breath', '#ff8a7a', .8); return; }
    if (i < 4 && !hero.slots[i]) { note(hero.known.length ? 'That page is blank. Open the grimoire and solve an exercise.' : 'You have not earned a spell yet. Open the grimoire and solve an exercise.'); return; }
    if (i < 4 && hero.slots[i].mana > mana && !(slotCool[i] > 0)) { floater(me.x, me.y + 2.1, me.z, 'not enough mana', '#8fc0ff', .9); if (!warned.mana) { warned.mana = 1; note('Your mana is spent. It comes back slowly when you take a break from fighting, and all of it when you sleep at an inn.', 5); } return; }
    if (i < 4 && hero.slots[i].effect === 'combining' && hero.slots.filter(Boolean).length < 2) return note('There is nothing to combine. Put other spells on your other pages.', 3);
    const c = R.cast(i); if (c.shot === undefined) return;
    if (c.parts) { const list = quiz?.copies ? c.parts.slice(0, 1) : c.parts, col = color(list[0].element); me.lock = .3 + .17 * list.length; me.yaw = cam.yaw; me.body.cast(col); play('cast', .5); flash(me.x, me.y + me.up + 1.3, me.z, 1.5, '#ffe08a', .4); const next_ = k => ({left: k ? .17 : .13, go() { throwSpell(i, list[k], color(list[k].element)); if (k + 1 < list.length) me.held = next_(k + 1); }}); return me.held = next_(0); }
    me.lock = .4; const col = color(c.element); me.yaw = cam.yaw; me.body.cast(col); play('cast', .5);
    me.held = {left: .13, go: () => throwSpell(i, c, col)}; // out of the book, into the hands
  }
  /** No magic at all: while the spells cool down there are only fists, and they reach as far as an arm. */
  const REACH = 1.6, before_ = () => alive().filter(f => { const dx = f.x - me.x, dz = f.z - me.z, l = hypot(dx, dz) || 1; return (dx * -sin(me.yaw) + dz * -cos(me.yaw)) / l > .2 || l < f.body.radius + .5; }).map(f => [gap(f, me.x, me.z, me.x, me.z), f]).sort((a, b) => a[0] - b[0])[0];
  function punch() {
    if (reeling) { floater(me.x, me.y + 2.1, me.z, 'out of breath', '#ff8a7a', .8); return; }
    const c = R.cast(4); if (c.shot === undefined) return;
    me.lock = .42; me.yaw = cam.yaw; const [d, f] = before_() || [99]; me.body.punch(c.step);
    me.lunge = d > .8 && d < 3.4 ? min(2, d - .7) / .13 : 0; me.held = {left: .13, go: () => { me.lunge = 0; if (quiz?.copies) { const c = pointed(true); if (c) { play('hit', .4); return unmask(c); } return play('dodge', .25); } const [near, o] = before_() || [99]; if (near < REACH) land1(o, c.shot, 0, false, '', '#fff'); else { play('dodge', .25); if (f && f.hunt && !warned.reach) { warned.reach = 1; note('Fists only reach as far as your arm. Spells reach further.', 3); } } }};
  }
  /** The hands let go of a spell. It flies straight to where the hero is aiming, and nowhere else. */
  function throwSpell(i, c, col) {
    const name = i < 4 ? c.name : '', p = sight(), away = hypot(p.x - me.x, p.z - me.z); me.yaw = atan2(me.x - p.x, me.z - p.z);
    const dx = -sin(me.yaw), dz = -cos(me.yaw), x = me.x + dx * .8, z = me.z + dz * .8, y = me.y + me.up + me.sit + 1.3, missed = (x, y, z) => floater(x, y, z, 'missed', '#d5d9ea', .85);
    if (quiz?.copies && i < 6) { const o = pointed(), to = o ? new T.Vector3(o.x, ground(o.x, o.z) + 1.3, o.z) : new T.Vector3(p.x, p.y, p.z); tube(new T.Vector3(x, y, z), to, .2, col, .35); flash(to.x, to.y, to.z, 1.6, col, .4); return o ? unmask(o) : missed(p.x, p.y + 1, p.z); }
    if (c.shape === 'bolt' || c.shape === 'control') {
      const l = hypot(p.x - x, p.y - y, p.z - z) || 1, v = 46; shoot({shot: c.shot, name, x, y, z, vx: (p.x - x) / l * v, vy: (p.y - y) / l * v, vz: (p.z - z) / l * v, color: col, size: .3, missed});
    } else if (c.shape === 'burst') { const k = min(1, 28 / (away || 1)), X = me.x + (p.x - me.x) * k, Z = me.z + (p.z - me.z) * k, Y = max(p.y, ground(X, Z) + .6); flash(X, Y, Z, 3.6, col, .55); if (!strikeAll(X, Z, 3.6, c.shot, name, col)) missed(X, Y + 1.2, Z); }
    else if (c.shape === 'beam') {
      const l = hypot(p.x - x, p.y - y, p.z - z) || 1, ex = x + (p.x - x) / l * 30, ey = y + (p.y - y) / l * 30, ez = z + (p.z - z) / l * 30;
      A.set(x, y, z); const a = A.clone(), b = new T.Vector3(ex, ey, ez); tube(a, b, .3, col, .45); tube(a, b, .1, '#fff', .5);
      const hit = alive().filter(e => gap(e, x, z, ex, ez) < .4 && !(e.rise > 0) && y + (ey - y) * min(1, hypot(e.x - x, e.z - z) / 30) < e.y - (e.sink || 0) + tall(e) + .4); for (const e of hit) land1(e, c.shot, 0, false, name, col); if (!hit.length) missed(p.x, p.y + 1, p.z);
    } else if (c.shape === 'storm') {
      for (let k = 0; k < 9; k++) { const a = k * .698, px = me.x + sin(a) * 7.5, pz = me.z + cos(a) * 7.5; bolt(new T.Vector3(px, 11, pz), new T.Vector3(px, ground(px, pz), pz), col, .12); }
      flash(me.x, me.y + 1, me.z, 11, col, .6); if (!strikeAll(me.x, me.z, 11, c.shot, name, col)) missed(me.x, me.y + 2.6, me.z); if (c.element === 'lightning') play('thunder', .5);
    } else if (c.shape === 'qed') {
      const g = ground(p.x, p.z), a = new T.Vector3(p.x, 34, p.z), b = new T.Vector3(p.x, g, p.z), f = p.foe || alive().filter(f => !f.under).map(f => [gap(f, p.x, p.z, p.x, p.z), f]).filter(([d]) => d < 2.5).sort((a, b) => a[0] - b[0])[0]?.[1]; tube(a, b, 1.1, col, .8); tube(a, b, .4, '#fff', .9); flash(p.x, g + 1, p.z, 5, schoolColor(), .8);
      if (f) { note('Quod erat demonstrandum.'); land1(f, c.shot); } else { missed(p.x, g + 2, p.z); note('A fine proof, but of something else. Aim first!'); }
    }
  }
  function strikeAll(x, z, r, shot, name, col) { const hit = alive().filter(e => gap(e, x, z, x, z) < r); for (const e of hit) land1(e, shot, 0, false, name, col); return hit.length; }
  function shoot(s) {
    s.mesh = new T.Group(); const core = new T.Mesh(sphere, new T.MeshBasicMaterial({color: '#fff', fog: false})), halo = new T.Sprite(new T.SpriteMaterial({map: Art.dotTex, color: s.color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false}));
    core.scale.setScalar(s.size * .5); halo.scale.setScalar(s.size * 6); s.mesh.add(core, halo); s.age = 0; scene.add(s.mesh); shots.push(s);
  }
  function stepShots(dt) {
    for (const s of shots) {
      s.age += dt; if (s.age > 4) s.gone = true;
      const v = hypot(s.vx, s.vy, s.vz);
      if (!s.hostile && s.target && !s.target.dead) { const t = s.target, dx = t.x - s.x, dy = t.y + 1 - s.y, dz = t.z - s.z, l = hypot(dx, dy, dz) || 1, k = min(1, dt * 9); s.vx += (dx / l * v - s.vx) * k; s.vy += (dy / l * v - s.vy) * k; s.vz += (dz / l * v - s.vz) * k; }
      const x = s.x, z = s.z; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      const near = (px, pz, r) => { const dx = s.x - x, dz = s.z - z, l = dx * dx + dz * dz, k = l ? clamp(((px - x) * dx + (pz - z) * dz) / l, 0, 1) : 0; return hypot(px - x - dx * k, pz - z - dz * k) < r; };
      if (s.hostile) {
        if (doubles.some(v => near(v.x, v.z, .55) && (hurt(v), true))) s.gone = true;
        else if (near(me.x, me.z, .7) && s.y > me.y + me.up - .2 && s.y < me.y + me.up + me.sit + 2.1) { blow(s.hostile, s.damage); s.gone = true; flash(s.x, s.y, s.z, .7, s.color, .25); }
        else if (flock.some(v => near(v.x, v.z, .55) && (hurt(v, 13), true))) s.gone = true;
        else if (land.solids.some(o => abs(o.x - s.x) < 1.5 && near(o.x, o.z, o.r))) s.gone = true;
      } else for (const f of foes) if (!f.dead && gap(f, x, z, s.x, s.z) < .3 && (s.friend || (s.y < f.y - (f.sink || 0) + tall(f) + .3 && s.y > f.y - (f.sink || 0) - .6))) { s.missed = null; land1(f, s.shot, 0, s.friend, s.name, s.color); s.gone = true; flash(s.x, s.y, s.z, 1, s.color, .3); break; }
      if (s.y < ground(s.x, s.z) || (s.missed && s.age > .9)) s.gone = true; if (s.gone && s.missed) s.missed(s.x, s.y + 1, s.z);
      if (s.gone && s.hostile) spark(s.x, s.y, s.z, s.color, 8, 2, .3);
      spark(s.x, s.y, s.z, s.color, 1, .35, .35); s.mesh.position.set(s.x, s.y, s.z);
    }
    for (const s of shots) if (s.gone) scene.remove(s.mesh);
    shots = shots.filter(s => !s.gone);
  }
  /** A spell reaches a creature: the rules say what happens, and this shows it. */
  function land1(f, shot, echo = 0, friend = false, name = '', col = '#fff') {
    if (f.dead || f.under || f.rise > 0) return;
    f.hunt = true; if (f.shut > 0) { floater(f.x, f.y + 3, f.z, f.wards ? 'a stolen ward' : quiz?.riddle ? 'first an answer' : quiz?.drawn ? 'inside his circle' : quiz?.asks ? 'behind his instruments' : quiz?.feast ? 'too dark' : 'shut', '#cfe3ff', .8); spark(f.x - 1.8, f.y + 1.5, f.z, '#cfe3ff', 6, 3, .3, 5); return; }
    const r = R.hit(f.h, shot, echo), y = f.y + 1.7 * f.body.root.scale.x;
    if (r.held) { if (!friend) note(`Shield: only a ${f.d.shield} spell breaks it.`); flash(f.x, f.y + 1, f.z, 1.3, '#cfe3ff', .3); return; }
    if (r.broken) { floater(f.x, y + .5, f.z, 'shield broken', '#cfe3ff'); flash(f.x, f.y + 1, f.z, 2, '#cfe3ff'); }
    if (r.enigma && !friend) note('You have no proof against this creature. Open the grimoire and solve an exercise!');
    play('hit', .4); spark(f.x, f.y + 1.1, f.z, '#fff', 8, 2.5, .35, 4); if (f.d.id === 'harrowgate' && !r.killed) copy(f, name, col);
    floater(f.x, y, f.z, String(r.dealt), r.weak ? '#ffd94a' : r.resisted ? '#aeb0c6' : '#fff', r.weak ? 1.35 : r.resisted ? .85 : 1.05);
    if (r.reborn) { note('It rises from its ashes. Frost would have kept them cold.'); flash(f.x, f.y + 1, f.z, 4, '#ff7a1f'); }
    if (r.interrupt && f.wind > 0) { f.wind = 0; f.wait = 1; floater(f.x, y + .5, f.z, 'interrupted', '#9db0ff', .8); }
    if (r.knockback) { const dx = f.x - me.x, dz = f.z - me.z, l = hypot(dx, dz) || 1; f.kx = dx / l * 15; f.kz = dz / l * 15; }
    if (r.steady) note('It has only just come to its senses. Its mind cannot be clouded again so soon.');
    if (r.mindless) note('A machine has no mind to frighten or confuse.');
    if (r.echo) {
      const thunder = r.echo > 5, from = new T.Vector3(f.x, f.y + 1, f.z);
      if (thunder) { bolt(new T.Vector3(f.x, 16, f.z), from, color('lightning'), .2); flash(f.x, f.y + 1, f.z, r.echoRange / 100, color('lightning'), .5); play('thunder', .8); }
      const near = alive().filter(o => o !== f && !o.under && gap(o, f.x, f.z, f.x, f.z) < r.echoRange / 100).sort((a, b) => hypot(a.x - f.x, a.z - f.z) - hypot(b.x - f.x, b.z - f.z)).slice(0, r.echo);
      for (const o of near) { if (!thunder) bolt(from, new T.Vector3(o.x, o.y + 1, o.z), color('lightning'), .08); land1(o, shot, 1); }
    }
    if (r.killed) {
      f.dead = .001; f.wind = 0; flash(f.x, f.y + 1, f.z, 2.2, '#ffe6a8', .7); R.defeat(f.h); respawn = land.fires ? 12 : 25; if (f.pupil) pupilDown();
      const left = R.spoils(f.d.id, Math.random()); if (left.packed) note(`You found ${left.name}.`); else if (left.name) note(warned.full ? `${f.d.name} is defeated. Your bag is full.` : `Your bag is full: twenty things, and not one more. You leave ${left.name} behind.`, warned.full ? 2 : 4); else note(`${f.d.name} is defeated.`, 2); if (left.name && !left.packed) warned.full = 1;
      if (target === f) { target = null; const g = alive().filter(o => o.hunt && hypot(o.x - me.x, o.z - me.z) < 20).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; if (g) target = g; }
      const fall = FALLEN[f.d.id]?.(f); if (fall) { then = fall; } refresh(); hear(); save(); if (then && state === 'play') { const go_ = then; then = null; go_(); }
    }
  }
  /** Nobody sees the hero for a while: what was hunting goes to look where it last saw them. */
  function conceal() {
    if (!canAct() || !hero.veil || hidden) return; if (wings) return note('With those wings? Land first.', 2.5); if (steed) return note('Climb down first. A mount cannot be hidden.', 3);
    if (F(16) <= 0 && hero.veil.mana > mana) return floater(me.x, me.y + 2.1, me.z, 'not enough mana', '#8fc0ff', .9);
    if (!R.hide()) return; input.ward = false; flash(me.x, me.y + 1, me.z, 1.8, '#cfe0ff', .5); spark(me.x, me.y + 1, me.z, '#dfe9ff', 26, 2.6, .8, 4); play('rewind', .3); if (target && !target.d.boss) target = null;
    note(lose() ? 'They have lost you. Run!' : 'Nobody sees you now. Keep away from them, and be quick.', 2.4);
  }
  /** Whatever was hunting the hero has lost them, and looks where it last saw them. */
  function lose() { let n = 0; for (const f of alive()) { f.last = [me.x, me.z]; if (!f.hunt) continue; n++; f.wind = 0; f.daze = 1.3; if (!f.d.boss && !f.pupil) { f.hunt = false; f.lost = 7; f.think = 5; const a = range(0, 6.28); f.goal = [me.x + 3 * sin(a), me.z + 3 * cos(a)]; } if (f.d.speed) floater(f.x, f.y + 2.8 * f.body.root.scale.x, f.z, '?', '#fff1c4', 1.3); } return n; }
  /** The hero turns to glass, or back. */
  function glass(back) { const m = me.body?.skin; if (!m) return; m.transparent = !back; m.opacity = back ? 1 : .3; m.needsUpdate = true; document.body.classList.toggle('unseen', !back); if (back && state === 'play') { spark(me.x, me.y + 1, me.z, '#dfe9ff', 16, 2, .6, 4); play('page', .3); } }
  function bumped(f) { R.unveil(); hidden = false; glass(true); f.hunt = true; f.wait = .5; floater(f.x, f.y + 2.8 * f.body.root.scale.x, f.z, '!', '#ff8a6a', 1.4); note('It has bumped into you, and now it sees you!', 2.6); }
  function turnBack() {
    if (!canAct() || !hero.time) return; if (hero.time.mana > mana) return floater(me.x, me.y + 2.1, me.z, 'not enough mana', '#8fc0ff', .9);
    const m = past.get(R.rewind()); if (!m) return;
    flash(me.x, me.y + 1, me.z, 3, '#cfeaff'); for (const s of shots) scene.remove(s.mesh); shots = [];
    me.x = m.x; me.z = m.z; for (const [h, x, z, w, wait] of m.foes) { const f = foes.find(o => o.h === h && !o.dead); if (f) Object.assign(f, {x, z, wind: w, wait, kx: 0, kz: 0}), f.body.jump?.(); }
    past.clear(); flash(me.x, me.y + 1, me.z, 9, '#cfeaff', .8); play('rewind', .7); note(hero.time.name + ': the last seconds have not happened yet.');
  }

  // ================================================================ moving the hero
  function keepIn(o, r) {
    for (const s of land.solids) { const dx = o.x - s.x, dz = o.z - s.z, need = s.r + r; if (abs(dx) < need && abs(dz) < need) { const l = hypot(dx, dz); if (l < need && l > .001) { o.x = s.x + dx / l * need; o.z = s.z + dz / l * need; } } }
    land.keep(o);
  }
  function roll() {
    if (steed?.fly || wings && me.up > .1) { input.sink = true; return; } if (!canAct() || me.roll > 0 || !R.dodge()) return;
    let [x, z] = wish(); if (!x && !z) { x = sin(me.yaw); z = cos(me.yaw); } const l = hypot(x, z); me.roll = 1; me.rx = x / l; me.rz = z / l; me.yaw = atan2(-me.rx, -me.rz); play('dodge', .5);
  }
  const jump = () => { if (steed?.m.flies || wings) input.rise = true; else if (canAct() && me.up <= 0) me.vy = steed ? 8.4 : 6.6; };
  function wish() {
    const k = input.keys, x = input.x + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = input.z + (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    const l = max(1, hypot(x, y)), s = sin(cam.yaw), c = cos(cam.yaw); return [(x * c + y * s) / l, (y * c - x * s) / l];
  }
  function stepMe(dt) {
    if (me.lock > 0) me.lock -= dt; if (me.held) { if (me.down) me.held = null; else if ((me.held.left -= dt) <= 0) { const h = me.held; me.held = null; h.go(); } } if (me.bumped > 0) me.bumped -= dt;
    let vx = 0, vz = 0;
    if (me.roll > 0) { me.roll -= dt / .55; const v = (steed ? 16 : 12) * max(.25, me.roll); vx = me.rx * v; vz = me.rz * v; }
    else if (me.lunge > 0 && me.held && !me.down) { vx = -sin(me.yaw) * me.lunge; vz = -cos(me.yaw) * me.lunge; }
    else if (steed && !me.down) [vx, vz] = gallop(dt);
    else if (wings?.back && me.up > 0) { const [x, z] = wings.back, l = hypot(x - me.x, z - me.z) || 1; vx = (x - me.x) / l * min(9, l * 3); vz = (z - me.z) / l * min(9, l * 3); }
    else if (!me.down) { const [x, z] = wish(), v = warded ? 2.4 : wings && me.up > .3 ? wings.open ? 10 : 7.4 : 6.6; vx = x * v; vz = z * v; if (hypot(x, z) > .05 && me.lock <= 0) me.yaw += turn(me.yaw, atan2(-x, -z)) * min(1, dt * 12); }
    me.speed = me.roll > 0 ? 0 : hypot(vx, vz); me.x += vx * dt; me.z += vz * dt; for (const p of folk) { const dx = me.x - p.x, dz = me.z - p.z, l = hypot(dx, dz); const n = steed ? 1.3 : .8; if (l < n && l > .001 && me.up < 2) { me.x = p.x + dx / l * n; me.z = p.z + dz / l * n; } } besideDens(); if (above()) land.keep(me); else keepIn(me, steed ? .65 : .35); if (lesson?.on || bout) circle(me, .35); me.y = ground(me.x, me.z); if (land.water !== undefined && me.y < land.water - .12 && me.speed > 1 && Math.random() < dt * 22) spark(me.x + range(-.3, .3), land.water + .05, me.z + range(-.3, .3), '#d6ecee', 1, 1.2, .4, 5);
    if (steed?.fly) soarOn(dt); else if (wings) glide(dt); else if (me.vy || me.up > 0) { me.up += me.vy * dt; me.vy -= 17 * dt; if (me.up <= 0) { me.up = 0; me.vy = 0; } }
    me.high += ((steed ? me.sit * .8 + (steed.fly ? me.up : 0) : wings ? me.up : 0) - me.high) * min(1, dt * 8);
  }
  /** Where the camera would be, and the point it would look at. */
  function eye(yaw, pitch, far) {
    const s = sin(yaw), c = cos(yaw), side = innerWidth < innerHeight ? .75 : 1.05, px = me.x + c * side, pz = me.z - s * side, h = me.y + 1.7 + me.high, l = far * cos(pitch), x = px + s * l, z = pz + c * l;
    return {s, c, px, pz, x, z, y: max((above() ? max(land.top(x, z), ground(x, z)) : ground(x, z)) + .5, h + far * sin(pitch) + .35), lx: px - s * 4, ly: h + .05 - sin(pitch) * 1.2, lz: pz - c * 4};
  }
  function stepCamera(dt) {
    if (cam.free > 0) cam.free -= dt;
    const portrait = innerWidth < innerHeight, want = (aim ? 3.2 : portrait ? 7 : 5.8) + (steed ? aim ? 1.4 : 2.4 : wings?.open && me.up > 2 ? 1.6 : 0), {s, c, px, pz} = eye(cam.yaw, cam.pitch, cam.far);
    let far = want;
    if (!above()) for (const o of land.solids) { if (abs(o.x - px) > 9 || abs(o.z - pz) > 9) continue; const ox = o.x - px, oz = o.z - pz, k = ox * s + oz * c; if (k > .8 && k < want + .5 && abs(ox * c - oz * s) < o.r + .2) far = min(far, max(1.6, k - o.r - .3)); }
    if (below()) { const {x0, x1, z: hz} = land.ROOM, k = 1 / max(.2, cos(cam.pitch)); far = max(.9, min(far, (s > 0 ? x1 - px : px - x0) / max(.001, abs(s)) * k, (c > 0 ? hz - pz : hz + pz) / max(.001, abs(c)) * k)); if (cam.far > far) cam.far = far; }
    cam.far += (far - cam.far) * min(1, dt * (far < cam.far ? 14 : 3));
    const {x, y, z, lx, ly, lz} = eye(cam.yaw, cam.pitch, cam.far), k = min(1, dt * 16);
    cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; cam.z += (z - cam.z) * k; if (below()) { cam.x = clamp(cam.x, land.ROOM.x0, land.ROOM.x1); cam.z = clamp(cam.z, -land.ROOM.z, land.ROOM.z); }
    camera.position.set(cam.x + (me.bumped > 0 ? range(-.05, .05) : 0), cam.y + (me.bumped > 0 ? range(-.05, .05) : 0), cam.z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld();
  }
  function release() { input.x = input.z = 0; input.keys.clear(); input.ward = input.rise = input.sink = false; R.ward(0); stickAt = null; $('stick').firstElementChild.style.transform = ''; }

  // ================================================================ hands
  let stickAt = null, look = null;
  const turnView = (dx, dy) => { const k = (aim ? 1.5 : 3.2) / min(innerWidth, innerHeight); cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * .7, -.45, .9); cam.free = 1.4; };
  const knob = $('stick').firstElementChild;
  $('view').addEventListener('pointerdown', e => {
    if (state !== 'play' && state !== 'ride') return; e.preventDefault(); wake(); try { $('view').setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
    if (state === 'play' && e.pointerType !== 'mouse' && e.clientX < innerWidth * .42 && !stickAt) stickAt = {id: e.pointerId, x: e.clientX, y: e.clientY};
    else if (!look) look = {id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), mouse: e.pointerType === 'mouse'};
  });
  $('view').addEventListener('pointermove', e => {
    if (stickAt?.id === e.pointerId) { const r = 52; let x = (e.clientX - stickAt.x) / r, y = (e.clientY - stickAt.y) / r; const l = hypot(x, y); if (l > 1) { x /= l; y /= l; } input.x = abs(x) < .12 ? 0 : x; input.z = abs(y) < .12 ? 0 : y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
    else if (look?.id === e.pointerId) { turnView(e.clientX - look.x, e.clientY - look.y); look.x = e.clientX; look.y = e.clientY; }
  });
  const lift = e => {
    if (stickAt?.id === e.pointerId) { stickAt = null; input.x = input.z = 0; knob.style.transform = ''; }
    if (look?.id === e.pointerId) { const tap = hypot(e.clientX - look.sx, e.clientY - look.sy) < 8 && performance.now() - look.at < 260; if (tap) { if (look.mouse) cast(4); else tapped(e.clientX, e.clientY); } look = null; }
  };
  $('view').addEventListener('pointerup', lift); $('view').addEventListener('pointercancel', lift);
  /** A tap turns the view to the place that was tapped. Whatever stands there may have moved on by then. */
  function tapped(x, y) { if (state !== 'play') return; const d = new T.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize(), c = camera.position; let t = 24; for (const f of alive()) { if (f.under) continue; for (const [X, Z] of spot(f)) { const k = (X - c.x) * d.x + (f.y + 1 - c.y) * d.y + (Z - c.z) * d.z; if (k > 1 && k < t && hypot(c.x + d.x * k - X, c.z + d.z * k - Z) < f.body.radius + .5) t = k; } } lookTo(c.x + d.x * t, c.y + d.y * t, c.z + d.z * t); }
  let holding = 0;
  press($('atk'), () => { cast(4); clearInterval(holding); holding = setInterval(() => cast(4), 90); }, () => clearInterval(holding));
  function shield() {
    if (!canAct() || reeling) return;
    if (!hero.ward) return note('You have not earned a shield yet. The second moderate exercise in the grimoire teaches one.', 3);
    if (hero.ward.mana > mana) return floater(me.x, me.y + 2.1, me.z, 'not enough mana', '#8fc0ff', .9);
    input.ward = true; R.ward(1);
  }
  press($('ward'), shield, () => { input.ward = false; R.ward(0); });
  press($('roll'), roll, () => { input.sink = false; }); press($('jump'), jump, () => { input.rise = false; }); press($('riding'), rideOut); press($('pot'), drink); press($('choc'), eat); press($('bagb'), openBag); press($('qed'), () => cast(5)); press($('time'), turnBack); press($('veil'), conceal); press($('power'), usePower);
  press($('lock'), toggleAim); press($('bookb'), () => openBook()); press($('menub'), () => openMenu()); press($('prompt'), use);
  /** Looks closely: the view comes nearer and turns more slowly. */
  function toggleAim() { if (canAct()) aim = !aim; }
  function drink() { if (canAct() && R.potion()) { flash(me.x, me.y + 1, me.z, 1.3, '#5dff9a'); play('solved', .25); } }
  /** The prize of the olympiads: all the mana, and courage for a minute. */
  function eat() {
    if (!canAct()) return; if (!R.chocolate()) { if (F(17) > 0 && !reeling) note('You are still encouraged, and your mana is full. Keep it.', 2.5); return; }
    flash(me.x, me.y + 1, me.z, 2, '#ffd98a', .6); spark(me.x, me.y + 1.2, me.z, '#ffe9a8', 24, 2.4, 1, -1); floater(me.x, me.y + 2.3, me.z, 'all your mana', '#9fd0ff', 1.2); play('solved', .35); note(warned.sweet ? 'You feel encouraged.' : 'Chocolate! Your mana is full, and for a minute your spells hit harder.', 3); warned.sweet = 1; refresh();
  }
  const KEYS = {KeyP: drink, KeyB: openBag, KeyN: eat, KeyJ: () => cast(4), Digit1: () => cast(0), Digit2: () => cast(1), Digit3: () => cast(2), Digit4: () => cast(3), KeyX: () => cast(5), KeyG: () => openBook(), KeyR: toggleAim, KeyT: turnBack, KeyC: conceal, KeyV: usePower, KeyE: use, ShiftLeft: roll, ShiftRight: roll, Space: jump, KeyQ: shield, KeyH: rideOut, Escape: () => openMenu()};
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.code === 'Escape' && !contest) closeBook(); return; }
    if (state === 'talk') { if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); $('talk').firstElementChild.onclick(); } return; }
    if (state === 'book' && (e.code === 'Escape' || e.code === 'KeyG')) return contest ? undefined : closeBook();
    if (state === 'menu' && e.code === 'Escape') return closeMenu();
    if (state === 'draw') return e.code === 'Escape' ? closeSheet() : /^(Digit|Numpad)[1-9]$/.test(e.code) ? joinDot(+e.code.slice(-1) - 1) : undefined;
    if (state === 'bag') return ['Escape', 'KeyB'].includes(e.code) ? closeBag() : undefined;
    if (state === 'chess') return e.code === 'Escape' ? leaveBoard() : undefined; if (state === 'chart' && e.code === 'Escape') return closeChart();
    if (state === 'lock' && e.code === 'Escape') return closeLock(); if (state === 'end' && e.code === 'Escape') return $('endgo').onclick();
    if (state === 'ride' && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); return use(); }
    if (state !== 'play' || e.ctrlKey || e.metaKey) return;
    input.keys.add(e.code); if (KEYS[e.code] && !(e.repeat && e.code !== 'KeyJ')) { e.preventDefault(); wake(); KEYS[e.code](); }
  });
  addEventListener('keyup', e => { input.keys.delete(e.code); if (e.code === 'KeyQ') R.ward(0); if (e.code === 'Space') input.rise = false; if (e.code.startsWith('Shift')) input.sink = false; });
  addEventListener('blur', () => { if (state === 'play') release(); });
  addEventListener('contextmenu', e => e.preventDefault());

  // ================================================================ places and people
  const PLACES = {trail: 'The jungle trail', town: 'Jardim do Rio de Janeiro', school: 'The school', castle: 'The castles of the Serra', cavern: 'The Talking Rock', village: 'Água Fria', port: 'The river port', river: 'The river', valley: 'The Coffee Valley', cave: 'The cave on the hill', ...Realms.NAMES, ...Object.fromEntries(Object.entries(Abroad).map(([id, a]) => [id, a.name]))};
  /** Which place lies between a place and the trail, where every way begins. */
  const MAIN = Object.keys(Abroad).filter(id => !Abroad[id].side), JOURNEYS = MAIN.map(id => Abroad[id]);
  const TOWARDS = {town: 'trail', school: 'trail', castle: 'trail', cavern: 'trail', village: 'trail', port: 'town', river: 'town', valley: 'town', cave: 'school', ...Object.fromEntries(Realms.IDS.map(id => [id, Realms.TALES[id].hub])), ...Object.fromEntries(Object.keys(Abroad).map(id => [id, 'river']))};
  /** The country the hero is in, if it is not this one. */
  const abroad = () => Abroad[here], bossOf = () => abroad() ? R.boss(here) : '';
  const next = to => { for (let c = to; c; c = TOWARDS[c]) if (TOWARDS[c] === here) return c; return TOWARDS[here]; }, aboard = () => here === 'river' && me.x > 150, below = () => !!land.UNDER && me.x > land.UNDER;
  /** Where one goes from here to get to another place: a door, the boat, or the chart on the ship's table. */
  const wayTo = to => { const n = next(to), act = run => nearest(land.acts.filter(a => a.run === run)); return below() ? act('up') : abroad() && Realms.TALES[n]?.hub !== here ? act('chart') : here === 'river' && n !== 'town' ? act(aboard() ? 'chart' : 'sail') : aboard() ? act('row') : nearest(land.doors.filter(d => d.to === (hero.level < 5 && d.by === 'cart' && d.to === to && R.open(to) ? to : n))); };
  let folk = [], mates = [], place = null, goal = null;
  function clearFolk() { for (const p of [...folk, ...mates]) { scene.remove(p.body.root); p.mark.remove(); } folk = []; mates = []; aide = null; place = null; $('prompt').hidden = true; for (const d of dens) { scene.remove(d.body.root); d.mark.remove(); } dens = []; }
  const nameTag = (name, more) => { const s = el('span', {}, name), m = el('div', {className: 'n', hidden: true}, s); if (more) s.append(el('small', {textContent: more})); $('marks').append(m); return m; };
  const hearts = n => '♥'.repeat(n) + '♡'.repeat(3 - n);
  /** Puts everybody who is here now in their places, and companions beside the hero. */
  function gather() {
    clearFolk();
    const people = [...R.people(here).filter(p => !p.joined || !land.wild && !trying() && !(here === 'town' && !(p.id === 'jacira' && stepIs('the_rumour', 0)) && R.party().some(m => m.guide && m.id === p.id))), ...(here === 'river' && R.flag('passage') ? R.people('ocean') : [])], party = R.party();
    // a friend abroad walks along once the professor is beaten, and afterwards lives on the ship if there is no place at the hero's side
    const at = abroad(), friend = a => ({...a.friend, greeting: a.friend.aboard, bless: -1}), away = a => !party.some(p => p.id === a.friend.id);
    if (at && away(at) && (R.flag(at.free) && !at.side || bossOf() === at.engine)) { party.push(friend(at)); const i = people.findIndex(p => p.id === at.friend.id); if (i >= 0) people.splice(i, 1); }
    const freed = JOURNEYS.filter(a => R.flag(a.free)), uphill = R.flag('found_cave') && !R.flag('the_end'); // on the last evening everybody is on the hill
    if (!at && land.wild && R.flag('returned')) { const more = freed.filter(away), a = more.find(a => a.friend.student !== hero.field && !party.some(p => p.student === a.friend.student)) || more[0]; if (a) party.push(friend(a)); }
    if (here === 'river' && !uphill) for (const a of freed) if (away(a)) people.push(friend(a));
    if (here === 'cave' && uphill) { const says = (id, or) => (land.SAYS[id] || [or, or])[R.flag('victory') ? 1 : 0]; for (const p of [...Home.FRIENDS, ...freed.map(friend), {id: 'luzia', name: 'Luzia of the Quilombo'}]) if (!party.some(m => m.id === p.id)) people.push({...p, greeting: says(p.id, ''), bless: -1}); }
    if (land.realm) withGuide(people, party); if (at && bossOf() === at.prof) people.push({id: at.prof, name: at.professor, greeting: '', bless: -1, duel: true, wanted: true});
    if (here === 'cavern' && deepStep() >= 0 || escorting()) for (const p of R.people('town')) if (['jacira', 'caetano'].includes(p.id) && party.length < 3 && !party.some(m => m.id === p.id)) party.push({id: p.id, name: p.name, student: p.student, guide: true});
    const spots = land.places?.(people, below()) || {}; if (land.guide && !below()) spots[land.guide[0]] = land.guide[1]; if (here === 'town' && R.flag('cavern_free')) KIN.forEach(([name, , , at, thanks], i) => { if (!at || spots['kin' + i]) return; spots['kin' + i] = at; people.push({id: 'kin' + i, look: 'captive' + LOOK_[i], name, greeting: thanks, bless: -1, ask: {}}); });
    for (const p of people) {
      const s = spots[p.id]; if (!s) continue;
      const body = School.person(p.look || p.id, p.student), [name, more] = p.hall ? [p.name, p.hall] : p.name.split(', '), yaw = School.look(s[0], s[1], s[2], s[3]), ask = p.ask || (p.duel || here === 'cave' ? {} : R.asker(p.id));
      body.root.position.set(s[0], ground(s[0], s[1]), s[1]); body.root.rotation.y = yaw; scene.add(body.root);
      folk.push({...p, ask, short: name, x: s[0], z: s[1], body, mark: nameTag(name, ask.respect ? (more ? more + ' ' : '') + hearts(ask.rank) : more)});
    }
    // whoever plays chess stays at the table, except when the village burns, when there is a trial, or under the ground
    if (!below() && !trying() && !(land.fires && ['road', 'house', 'field'].includes(blazeStep()))) for (const c of Chess.PLAYERS[here] || []) { const body = School.person(c.id), [name, more] = c.name.split(', '), {x, z, to} = c.seat; body.root.position.set(x, ground(x, z) - .4, z); body.root.rotation.y = School.look(x, z, ...to); scene.add(body.root); folk.push({id: c.id, chess: c, short: name, greeting: '', bless: -1, ask: {}, x, z, body, mark: nameTag(name, more)}); }
    findDens(); const guided = here === 'town' && party.some(p => p.guide); if (!land.wild && !trying() && !guided) return;
    party.filter(p => (!guided || p.guide) && !folk.some(f => f.id === p.id)).forEach((p, i) => { const body = School.person(p.id, p.student), x = me.x - (i === 2 ? 2.6 : 1.5), z = me.z + [-1.6, 1.6, 0][i]; const o = {x, z}; keepIn(o, .3); scene.add(body.root); mates.push({...p, i, x: o.x, z: o.z, yaw: me.yaw, speed: 0, wait: 2, body, mark: nameTag(['wen', 'kiku'].includes(p.id) ? p.name : p.name.split(/[ ,]/)[0])}); });
  }
  function drawFolk(dt) {
    const busy = foes.some(f => f.hunt && !f.dead);
    for (const p of folk) {
      const dx = me.x - p.x, dz = me.z - p.z, d = hypot(dx, dz); p.body.update(dt, clock, dx, dz, lesson?.prof.id === p.id && lesson.raise > 0);
      const s = p.body.root.scale.y, a = !busy && d < (p.wanted ? 60 : 13) && !trying() && onScreen(p.x, 2.05 * s + ground(p.x, p.z) + .3, p.z); if (p.mark.hidden !== !a) p.mark.hidden = !a;
      if (a) { p.mark.classList.toggle('want', p.wanted); p.mark.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,-100%)`; p.mark.style.opacity = d < 13 ? 1 : .8; }
    }
    for (const p of mates) {
      p.body.root.position.set(p.x, state === 'ride' ? me.y : ground(p.x, p.z), p.z); p.body.root.rotation.y = p.yaw; p.body.walk ? p.body.walk(dt, clock, p.speed) : p.body.update(dt, clock, 0, 0);
      const a = !busy && !trying() && state !== 'ride' && onScreen(p.x, ground(p.x, p.z) + 2.3, p.z); if (p.mark.hidden !== !a) p.mark.hidden = !a; if (a) p.mark.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  /** Companions keep near the hero and help: see AMMAlly in the Unreal version. */
  /** The companions keep to the left and step out of the line of sight, so that the hero can aim. */
  function stepMates(dt) {
    for (const p of mates) {
      const side = [-1.7, -3.1, -2.4][p.i], back = [1.6, 1.9, 3.3][p.i], s = sin(me.yaw), c = cos(me.yaw), [tx, tz] = land.way && !land.sees(p, me) ? land.way(p, me) : [me.x + c * side + s * back, me.z - s * side + c * back], dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz); p.speed = 0; p.wait -= dt;
      if (hypot(me.x - p.x, me.z - p.z) > 35) { p.x = me.x + s; p.z = me.z + c; } else if (d > 1.2) { p.speed = min(steed ? 15 : 7.2, d * 3); p.x += dx / d * p.speed * dt; p.z += dz / d * p.speed * dt; p.yaw += turn(p.yaw, atan2(-dx, -dz)) * min(1, dt * 9); keepIn(p, .3); }
      const vs = sin(cam.yaw), vc = cos(cam.yaw), ox = p.x - camera.position.x, oz = p.z - camera.position.z, off = ox * vc - oz * vs, along = -ox * vs - oz * vc; if (along > 0 && along < cam.far + 5 && abs(off) < 1) { const k = (off > .3 ? 1 : -1) * 4.5 * dt; p.x += vc * k; p.z -= vs * k; keepIn(p, .3); }
      if (p.wait > 0) continue;
      const f = alive().filter(f => f.hunt && !f.under && hypot(f.x - p.x, f.z - p.z) < 22).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0]; if (!f || f.shut > 0 && RIDDLES[f.d.id]) continue;
      const shot = R.allyCast(p.id, f.h, Math.floor(Math.random() * 1e6)); if (shot.shot === undefined) continue;
      p.wait = range(2.2, 3.4); p.yaw = atan2(p.x - f.x, p.z - f.z); p.body.cast?.(color(shot.element)); const y = ground(p.x, p.z) + 1.3, ex = f.x - p.x, ez = f.z - p.z, l = hypot(ex, ez) || 1;
      shoot({shot: shot.shot, friend: true, target: f, x: p.x + ex / l * .6, y, z: p.z + ez / l * .6, vx: ex / l * 24, vy: 0, vz: ez / l * 24, color: color(shot.element), size: .2});
    }
  }

  // ================================================================ friends who come when the hero is in trouble
  const COMING = ['Behind me! Breathe. I have this one.', 'I heard you from the path. Here, on your feet!', 'You answered my question. Now I answer yours.', 'Nobody walks alone who counts like you. Up!'];
  let aide = null, tired = {};
  /** One at a time, and then that friend needs four minutes of rest. Not in class, not in a duel, not in the cave: there others watch. */
  function stepHelp(dt) {
    if (aide) {
      aide.left -= dt; if (aide.left > 0 || alive().some(f => f.hunt) && aide.left > -8) return;
      const m = aide; mates = mates.filter(p => p !== m); scene.remove(m.body.root); m.mark.remove(); aide = null; flash(m.x, ground(m.x, m.z) + 1, m.z, 1.8, '#ffd98a', .5); note(`${m.short}: “You can manage now. I will be near.”`, 3); if (m.lived) gather(); return;
    }
    if (me.down || lesson || bout || calling || !land.wild || here === 'cave' || trying() || F(0) <= 0 || F(0) > F(1) * .35 || !alive().some(f => f.hunt && hypot(f.x - me.x, f.z - me.z) < 30)) return;
    const h = R.helpers(here).find(h => !(tired[h.id] > clock)); if (!h) return;
    const back = R.help(h.id), short = h.name.split(',')[0], with_ = mates.find(m => m.id === h.id); tired[h.id] = clock + 240; play('levelup', .35); flash(me.x, me.y + 1, me.z, 2.6, '#ffd98a', .7); floater(me.x, me.y + 2.2, me.z, `+${back} health`, '#9dffb8', 1.25); note(`${short}: “${pick(COMING)}”`, 4);
    if (with_) return;
    const at = folk.find(p => p.id === h.id); if (at) { scene.remove(at.body.root); at.mark.remove(); folk = folk.filter(p => p !== at); }
    const free = [0, 1, 2].find(i => !mates.some(m => m.i === i)) ?? 2, body = School.person(h.id, h.student), o = {x: me.x + sin(me.yaw) * 2.5 - cos(me.yaw) * 1.6, z: me.z + cos(me.yaw) * 2.5 + sin(me.yaw) * 1.6}; keepIn(o, .3); scene.add(body.root); flash(o.x, me.y + 1, o.z, 2.2, '#ffd98a', .6);
    aide = {id: h.id, name: h.name, short, student: h.student, i: free, x: o.x, z: o.z, yaw: me.yaw, speed: 0, wait: .5, body, mark: nameTag(short, hearts(h.rank)), left: h.seconds, lived: !!at}; mates.push(aide);
  }

  // ================================================================ creatures that carry the hero
  const RIDE = new Set(['trail', 'town', 'port', 'village', 'river', 'castle', 'valley', ...Object.keys(Abroad).filter(id => id !== 'ocean' && id !== 'england')]), the = m => 'the ' + m.name;
  /** Empty, or why this creature does not come now. */
  const cannotRide = m => flock.length ? 'Not with people on foot behind you.' : below() ? 'Not under a roof.' : here === 'cave' ? `The ${m.name} will not go near the cave.` : !RIDE.has(here) ? 'Not in the halls. Think of the floor.' : aboard() ? 'Not on the ship. It has asked you not to.' : lesson || trying() ? 'Not now.' : bout || calling || foes.some(f => f.d.boss && !f.dead) ? 'Against the great ones you stand on your own feet.' : m.flies && here === 'trail' ? 'The canopy is too dense for wings. A creature that runs would do.' : '';
  function rideOut() {
    if (steed) return climbDown(); if (!canAct() || me.up > 0 || me.roll > 0) return; const m = stable.find(m => m.id === hero.mount && m.owned); if (!m) return note('No creature carries you yet. From level 8 on, look for one: the Spells page says where they live.', 4);
    if (reeling) return floater(me.x, me.y + 2.1, me.z, 'out of breath', '#ff8a7a', .8); const why = cannotRide(m); if (why) return note(why, 3);
    const body = Beasts.mount(m.id); if (!body || !R.ride(1)) return; scene.add(body.root, body.shade); steed = {m, body, yaw: me.yaw, vx: 0, vz: 0, vy: 0, lean: 0, fly: false, alt: 0, safe: [me.x, me.z]}; me.sit = body.seat - .44; me.body.sit = 1;
    flash(me.x, me.y + 1, me.z, 2.6, color(m.element), .5); play('dodge', .5); refresh(); note(`You ride ${the(m)}. Your ${m.element} spells do 20% more.${m.flies ? ' Hold Up to fly.' : ''}`, 4);
  }
  /** Down from the saddle; from the air it first looks for the ground. */
  function climbDown(now) {
    if (!steed) return; const ok = !steed.fly || land.room(me.x, me.z);
    if (!now && steed.fly) { if (!ok) return note('There is no room to climb down here.', 2.5); if (me.up > .5) { steed.landing = true; return; } }
    if (!ok) [me.x, me.z] = steed.safe; flash(me.x, me.y + me.up + 1, me.z, 1.8, color(steed.m.element), .4); scene.remove(steed.body.root, steed.body.shade); me.up += me.sit; me.vy = -.01; steed = null; me.sit = 0; if (me.body) me.body.sit = 0; input.rise = input.sink = false; R.ride(0); if (playing) refresh();
  }
  function gallop(dt) {
    const [x, z] = wish(), s = steed, run = s.m.speed / 100, v = warded ? 2.4 : s.fly ? min(17, run * .62) : s.m.flies ? 9 : run, k = min(1, dt * (s.fly ? 2.4 : 4.5)), old = s.yaw;
    s.vx += (x * v - s.vx) * k; s.vz += (z * v - s.vz) * k; if (hypot(s.vx, s.vz) > .5) s.yaw += turn(s.yaw, atan2(-s.vx, -s.vz)) * min(1, dt * 6); if (me.lock <= 0) me.yaw += turn(me.yaw, s.yaw) * min(1, dt * 8);
    s.lean += (clamp(turn(old, s.yaw) / dt * .16, -.45, .45) - s.lean) * min(1, dt * 5); return [s.vx, s.vz];
  }
  /** Above the roofs there is nothing to run into. */
  const above = () => !!steed?.fly && steed.alt > land.top(me.x, me.z) - .4 || !!wings?.open && me.up > .5 && me.y + me.up > land.top(me.x, me.z) - .4;
  /** What a land looks like from above, and from where one can walk away again. Worked out when somebody first takes off there. */
  function skies() {
    if (land.top) return; land.top = Beasts.skyline(gl, land.group); const W = 136, H = 94, X = -66, Z = -47, ok = new Uint8Array(W * H), at = (x, z) => Math.round(z - Z) * W + Math.round(x - X), todo = [at(me.x, me.z)]; ok[todo[0]] = 1;
    while (todo.length) { const c = todo.pop(), i = c % W, j = (c - i) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b, n = q * W + p; if (p < 0 || q < 0 || p >= W || q >= H || ok[n]) continue; const o = {x: p + X, z: q + Z}; keepIn(o, .4); if (hypot(o.x - p - X, o.z - q - Z) < .06) { ok[n] = 1; todo.push(n); } } }
    land.room = (x, z) => !!ok[at(x, z)];
  }
  function soarOn(dt) {
    const s = steed, up = input.rise || input.keys.has('Space'), down = input.sink || s.landing || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight'); if (up) s.landing = false; s.vy += ((up ? 6.5 : down ? -7.5 : 0) - s.vy) * min(1, dt * 5);
    const g = me.y, t = land.top(me.x, me.z), over = s.alt > t - .4, floor = over && t - g > .7 ? t : g; s.alt = min(s.alt + s.vy * dt, g + 19); s.sat = false;
    if (s.alt < floor + .02) { s.alt = floor; s.vy = max(0, s.vy); s.sat = true; if (floor === g) { s.fly = false; if (s.landing && land.room(me.x, me.z)) { s.landing = false; me.up = 0; return climbDown(true); } } else if (s.landing) { s.landing = false; note('There is no room to climb down here.', 2.5); } s.landing = false; }
    me.up = s.fly ? s.alt - g : 0;
  }
  function drawSteed(dt) {
    const s = steed, b = s.body, air = s.fly ? !s.sat : me.up > .12; if (!s.fly) { if (me.up <= 0 && !me.roll) s.safe = [me.x, me.z]; if (me.roll > 0) s.yaw += turn(s.yaw, me.yaw) * min(1, dt * 12); if (s.m.flies && canAct() && me.up <= 0 && (input.rise || input.keys.has('Space'))) { skies(); s.fly = true; s.alt = me.y + .05; s.vy = 3; flash(me.x, me.y + .3, me.z, 1.8, '#ffffff', .3); play('dodge', .4); } }
    b.climb = s.vy > 1; b.update(dt, clock, me.roll > 0 ? 9 : me.speed, air ? 1 : 0); b.root.position.set(me.x, me.y + me.up, me.z); b.root.rotation.set(s.fly ? clamp(s.vy * .05, -.3, .3) : 0, s.yaw, s.fly ? s.lean : s.lean * .3, 'YXZ');
    b.shade.position.set(me.x, max(me.y, land.water ?? -99) + .04, me.z); const r = me.body.root; r.position.set(me.x, me.y + me.up + me.sit + (b.bob || 0), me.z); r.rotation.y = s.yaw + clamp(turn(s.yaw, me.yaw), -1.3, 1.3);
    if (!s.fly && me.speed > 6 && Math.random() < dt * 16) spark(me.x + range(-.4, .4), me.y + .1, me.z + range(-.4, .4), '#e8d9b8', 1, .8, .45, 1);
  }

  // ================================================================ what only one class can do
  /** The word on the button, and the word while it lasts. */
  const POWER = {flight: ['Fly', 'Flying'], drawing: ['Draw', 'Creatures'], doubles: ['Doubles', 'Doubles'], chance: ['Toss', 'Coin']};
  let wings = null, doubles = [], coins = null, turn_ = 0;
  /** Whether there is room above for more than floating. */
  const sky = () => !cannotRide({name: 'sky', flies: true});
  function usePower() {
    const s = hero.power; if (!canAct() || !s) return; const e = s.effect;
    if (F(21) > 0) { if (e === 'flight' && wings) R.powerEnd(); return; }
    if (e === 'drawing') return openSheet();
    if (steed && e !== 'chance') return note(e === 'flight' ? 'Climb down first. Two pairs of wings would only argue.' : 'Climb down first.', 3); if (flock.length && e === 'flight') return note('Not now. The people behind you cannot fly.', 3);
    if (F(22) <= 0 && s.mana > mana) return floater(me.x, me.y + 2.1, me.z, 'not enough mana', '#8fc0ff', .9);
    if (reeling) return floater(me.x, me.y + 2.1, me.z, 'out of breath', '#ff8a7a', .8); if (!R.power()) return;
    ({flight: takeOff, doubles: split, chance: () => { coins = {n: 3, t: 0, up: null}; }})[e]();
  }
  /** Everything ends: another place, another scene. */
  function endPowers() { R.powerEnd(); fold(); for (const d of [...doubles]) puff(d); if (coins?.up) scene.remove(coins.up); coins = null; dismiss(); R.tick(0); }

  // ---------------------------------------------------------------- algebra: flight
  function takeOff() {
    const open = sky(); if (open) skies(); wings = {open, vy: 5, alt: me.y + me.up, back: null, body: Powers.wings(schoolColor()), told: false}; me.body.root.add(wings.body.root); me.vy = 0; me.up = max(me.up, .05);
    flash(me.x, me.y + 1, me.z, 2.6, '#dff0ff', .5); spark(me.x, me.y + 1, me.z, '#ffffff', 30, 3, .8, 2); play('dodge', .5); note(open ? 'You fly! Hold Up and Down, and cast as you like.' : 'There is no open sky here, but you float, out of reach of claws.', 3.5);
  }
  function fold() { if (!wings) return; me.body.root.remove(wings.body.root); wings = null; input.rise = input.sink = false; me.vy = me.up > 0 ? -.01 : 0; if (state === 'play') spark(me.x, me.y + me.up + 1.2, me.z, '#ffffff', 20, 2, .8, 4); }
  /** The nearest spot on which the hero could walk away again. */
  function landing() { for (let r = 0; r < 60; r++) for (let k = 0, n = max(1, r * 5); k < n; k++) { const a = k / n * 2 * PI, x = me.x + r * sin(a), z = me.z + r * cos(a), o = {x, z}; if (!land.room(x, z)) continue; keepIn(o, .4); if (land.room(o.x, o.z)) return [o.x, o.z]; } return [me.x, me.z]; }
  function glide(dt) {
    const w = wings, spent = F(21) <= 0, up = !spent && (input.rise || input.keys.has('Space')), down = spent || input.sink || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    if (!w.told && !spent && F(21) < 3) { w.told = true; if (me.up > 2) note('The wings are fading. Come down.', 2.5); }
    w.vy += ((up ? w.open ? 7 : 4.5 : down ? w.open ? -8 : -4.5 : 0) - w.vy) * min(1, dt * 5);
    if (!w.open) { const top = below() || here === 'school' ? 1.5 : 2.5; me.up = max(0, me.up > top ? max(top, me.up - 6 * dt) : min(top, me.up + w.vy * dt)); if (me.up <= 0) { w.vy = max(0, w.vy); if (spent) fold(); } return; }
    const g = me.y, t = land.top(me.x, me.z), room = land.room(me.x, me.z); if (me.up <= 0) w.alt = g; w.alt = min(w.alt + w.vy * dt, g + 19);
    const over = w.alt > t - .4, floor = over && t - g > .7 && !(spent && room) ? t : g; // tired wings sink through leaves, but not through a roof
    if (spent && !room && w.alt > g + .3) { w.back ||= landing(); w.alt = max(w.alt, t + .4); w.vy = max(0, w.vy); } else if (spent && w.back && hypot(w.back[0] - me.x, w.back[1] - me.z) < .5) w.back = null;
    if (w.alt < floor + .02) { w.alt = floor; w.vy = max(0, w.vy); }
    me.up = w.alt - g; if (me.up < .03) { me.up = 0; if (spent) fold(); }
  }

  // ---------------------------------------------------------------- geometry: figures on the ground
  let pets = [], drawn = null, sheet = null; // who came, the figure they came out of, and the one that is being drawn
  const MANY = ['', 'one', 'two', 'three'], RANK = {triangle: 'small', pentagram: 'strong', heptagram: 'great', enneagram: 'great'}, SKIP = ['', 'Join each point to the next one', 'Skip one point every time', 'Skip two points every time', 'Skip three points every time'], LENGTH = 150, ROUND = 118;
  const corner = (i, n) => [LENGTH + ROUND * sin(i * 2 * PI / n), LENGTH - ROUND * cos(i * 2 * PI / n)];
  const star = f => { let d = ''; for (let i = 0; i <= f.points; i++) d += (i ? 'L' : 'M') + corner(i * f.step % f.points, f.points).map(v => v.toFixed(1)).join(' '); return d; };
  function openSheet() {
    if (F(22) > 0) return floater(me.x, me.y + 2.1, me.z, `in ${Math.ceil(F(22))} s`, '#c8cbe0', .8); if (reeling) return floater(me.x, me.y + 2.1, me.z, 'out of breath', '#ff8a7a', .8);
    if (me.up > 0) return; if (land.water !== undefined && me.y < land.water - .1) return note('Not in the water. The lines would swim away.', 3); if (trying()) return note('Not before the board.', 3);
    const f = hero.figures; if (!f.some(x => x.who.length)) return note('Nobody would answer yet. Only creatures that you have beaten do.', 3.5);
    release(); state = 'draw'; play('page', .4); $('draw').hidden = false; const can = f.filter(x => x.open && x.mana <= mana); pickFigure(f.indexOf(can[can.length - 1] || f[0]));
  }
  function closeSheet() { $('draw').hidden = true; sheet = null; if (state === 'draw') state = 'play'; nearby(); }
  function pickFigure(k) {
    const f = hero.figures[k], n = f.points; sheet = {k, f, path: [], turn: 0, slips: 0, over: -1, held: false, done: false};
    $('figures').replaceChildren(...hero.figures.map((x, i) => { const b = el('button', {className: i === k ? 'on' : '', disabled: !x.open || x.mana > mana}); b.innerHTML = `<svg viewBox="20 20 260 260" aria-hidden="true"><path d="${star(x)}"/></svg>`; b.append(el('b', {textContent: x.name}), el('small', {textContent: !x.open ? `level ${x.level}` : x.mana > mana ? `needs ${x.mana} mana` : `${MANY[x.count]} ${RANK[x.name]}, ${x.mana} mana`})); b.setAttribute('aria-pressed', i === k); b.onclick = () => { play('page', .2); pickFigure(i); }; return b; }));
    const who = f.who.slice(0, 4).join(', ') + (f.who.length > 4 ? ' and others' : ''); $('drawsay').textContent = `${SKIP[f.step]}, and come back to where you began.`; $('drawwho').textContent = f.open ? `${f.count > 1 ? `${MANY[f.count][0].toUpperCase() + MANY[f.count].slice(1)} creatures come` : 'One creature comes'}, for ${Math.round(hero.stay)} seconds. ${f.who.length > 1 ? 'These may answer' : 'This one answers'}: ${who}.` : '';
    const dots = Array.from({length: n}, (_, i) => { const [x, y] = corner(i, n), [u, v] = [LENGTH + (x - LENGTH) * 1.19, LENGTH + (y - LENGTH) * 1.19]; return `<circle cx="${x}" cy="${y}" r="10"/><text x="${u}" y="${v}">${i + 1}</text>`; }).join('');
    $('chalk').innerHTML = `<circle class="rim" cx="${LENGTH}" cy="${LENGTH}" r="${ROUND}"/><path class="ghost" d="${n < 5 ? star(f) : ''}"/><path class="wrong"/><path class="line"/><path class="free"/>${dots}`;
  }
  /** The finger has reached a point. */
  function joinDot(i) {
    const s = sheet; if (!s || s.done || !s.f.open || i < 0 || i >= s.f.points) return; const n = s.f.points, from = s.path[s.path.length - 1], mark = () => [...$('chalk').querySelectorAll('circle:not(.rim)')].forEach((c, k) => c.setAttribute('class', s.path.includes(k) ? 'on' : ''));
    if (from === undefined) { s.path.push(i); mark(); return play('page', .25); } if (i === from) return;
    const way = (i - from + n) % n, want = s.turn || (way === s.f.step || way === n - s.f.step ? way : 0);
    if (way !== want) { s.slips++; const w = $('chalk').querySelector('.wrong'); w.setAttribute('d', `M${corner(from, n)}L${corner(i, n)}`); w.style.animation = 'none'; w.getBoundingClientRect(); w.style.animation = ''; play('fizzle', .25); navigator.vibrate?.(40); $('drawsay').textContent = way === n - s.turn ? 'Not back again. Go on round the circle.' : `Not that one. ${SKIP[s.f.step]}. (${s.slips * 3} s less)`; return; }
    s.turn = want; s.path.push(i); mark(); $('chalk').querySelector('.line').setAttribute('d', 'M' + s.path.map(k => corner(k, n).join(' ')).join('L')); play('page', .25);
    if (s.path.length > n) { s.done = true; $('chalk').classList.add('ready'); $('chalk').querySelector('.free').removeAttribute('d'); play('solved', .4); setTimeout(() => { $('chalk').classList.remove('ready'); if (sheet !== s) return; closeSheet(); rise(s); }, 420); }
  }
  {
    const at = e => { const b = $('chalk').getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 300, (e.clientY - b.top) / b.height * 300]; };
    const reach = (e, r) => { const s = sheet; if (!s) return; const [x, y] = at(e), n = s.f.points; let i = -1; for (let k = 0; k < n; k++) { const [u, v] = corner(k, n); if (hypot(u - x, v - y) < r) i = k; } if (i >= 0 && i !== s.over) joinDot(i); s.over = i; const l = s.path[s.path.length - 1]; if (!s.done && l !== undefined && s.held) $('chalk').querySelector('.free').setAttribute('d', `M${corner(l, n)}L${x} ${y}`); };
    $('chalk').addEventListener('pointerdown', e => { if (!sheet) return; e.preventDefault(); try { $('chalk').setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } sheet.held = true; sheet.over = -1; reach(e, 34); });
    $('chalk').addEventListener('pointermove', e => { if (sheet?.held) reach(e, 21); });
    for (const k of ['pointerup', 'pointercancel']) $('chalk').addEventListener(k, () => { if (!sheet) return; sheet.held = false; sheet.over = -1; $('chalk').querySelector('.free')?.removeAttribute('d'); });
    $('drawshut').onclick = closeSheet;
  }
  /** The figure burns on the ground, and somebody comes up at its points. */
  function rise(s) {
    const come = R.draw(s.k, s.slips, Math.floor(Math.random() * 1e6)); R.tick(0); if (!come.length) return; leave(); refresh();
    const big = Math.max(...come.map(d => d.tier)) > 7, size = big ? 3.4 : 2.7, c = {x: me.x - sin(cam.yaw) * (size + 1.2) + cos(cam.yaw) * 1.4, z: me.z - cos(cam.yaw) * (size + 1.2) - sin(cam.yaw) * 1.4}; keepIn(c, 1.2); const turn0 = cam.yaw;
    drawn = {...Powers.figure(s.f.points, s.f.step, size, '#7fd0ff', (x, z) => ground(c.x + x, c.z + z)), x: c.x, z: c.z}; drawn.root.position.set(c.x, 0, c.z); scene.add(drawn.root); flash(c.x, ground(c.x, c.z) + .4, c.z, size + 1, '#9fe0ff', .8); play('thunder', .5); navigator.vibrate?.(50);
    pets = come.map((d, i) => {
      const body = Art.creature(d), a = turn0 + (come.length > 1 ? i * 2 * PI / come.length : 0), far = come.length > 1 ? size * .8 : 0, o = {x: c.x + sin(a) * far, z: c.z + cos(a) * far}; keepIn(o, .5); scene.add(body.root); if (body.loose) scene.add(body.loose);
      const p = {i, d, body, x: o.x, z: o.z, y: ground(o.x, o.z), yaw: cam.yaw, born: 1, wait: 1.1 + i * .3, wind: 0, prey: null, speed: 0, sink: 0, mark: nameTag(d.name, ' ')}, col = color(d.element); flash(o.x, p.y + 1, o.z, 3, col, .9); tube(new T.Vector3(o.x, p.y + 12, o.z), new T.Vector3(o.x, p.y, o.z), .5, col, .7); return p;
    });
    const names = [...new Set(come.map(d => d.name))], who = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]; note(`${who} ${come.length > 1 ? 'rise' : 'rises'} from the ${s.f.name} to help you. Every exercise you solve now makes ${come.length > 1 ? 'them' : 'it'} stronger.`, 4.5);
  }
  /** They go back, and the figure with them. */
  function leave() { for (const p of pets) { flash(p.x, p.y + 1, p.z, 2.2, color(p.d.element), .5); scene.remove(p.body.root); if (p.body.loose) scene.remove(p.body.loose); p.mark.remove(); } pets = []; if (drawn) { scene.remove(drawn.root); drawn.free(); drawn = null; } }
  function dismiss() { if (!pets.length) return; leave(); R.powerEnd(); R.tick(0); }

  // ---------------------------------------------------------------- analysis: doubles
  function split() {
    for (let i = 0, n = R.clones(); i < n; i++) { const body = Art.hero(schoolColor()), a = me.yaw + [1.57, -1.57, 3.14][i], o = {x: me.x + sin(a) * 2.2, z: me.z + cos(a) * 2.2}; keepIn(o, .3); scene.add(body.root); body.skin.transparent = true; body.skin.opacity = .86; doubles.push({double: true, i, body, x: o.x, z: o.z, yaw: me.yaw, hp: 3, wait: .5 + i * .45, speed: 0, ow: 0}); tube(new T.Vector3(me.x, me.y + 1, me.z), new T.Vector3(o.x, me.y + 1, o.z), .25, '#cfd8ff', .4); flash(o.x, ground(o.x, o.z) + 1, o.z, 1.8, '#cfd8ff', .5); }
    for (const f of alive()) f.pick = 0; play('rewind', .35); note(`There are ${doubles.length === 2 ? 'three' : 'four'} of you now. Let them guess.`, 3);
  }
  function puff(d) { if (!doubles.includes(d)) return; doubles = doubles.filter(o => o !== d); scene.remove(d.body.root); const y = ground(d.x, d.z); flash(d.x, y + 1, d.z, 1.5, '#cfd8ff', .4); spark(d.x, y + 1, d.z, '#dfe6ff', 24, 2.6, .8, 2); for (const f of alive()) if (f.prey === d) f.pick = 0; }
  function stepDoubles(dt) {
    for (const d of [...doubles]) {
      if (F(21) <= 0 || me.down) { puff(d); continue; }
      d.wait -= dt; d.ow = max(0, d.ow - dt); d.speed = 0; const f = alive().filter(f => f.hunt && !f.under && !(f.rise > 0) && hypot(f.x - d.x, f.z - d.z) < 24 && (!land.sees || land.sees(d, f))).sort((a, b) => hypot(a.x - d.x, a.z - d.z) - hypot(b.x - d.x, b.z - d.z))[0];
      const side = [2.5, -2.5, 0][d.i], back = [-.4, -.4, 2.6][d.i], s = sin(me.yaw), c = cos(me.yaw), [x, z] = land.way && !land.sees(d, me) ? land.way(d, me) : [me.x + c * side + s * back, me.z - s * side + c * back], dx = x - d.x, dz = z - d.z, l = hypot(dx, dz) || 1;
      if (l > 30) { d.x = me.x; d.z = me.z; } else if (l > .9) { d.speed = min(wings ? 11 : 7.4, l * 3.4); d.x += dx / l * d.speed * dt; d.z += dz / l * d.speed * dt; d.yaw += turn(d.yaw, atan2(-dx, -dz)) * min(1, dt * 9); } keepIn(d, .3);
      if (f && d.speed < 1) d.yaw += turn(d.yaw, atan2(d.x - f.x, d.z - f.z)) * min(1, dt * 9);
      if (!f || d.wait > 0 || f.shut > 0 && RIDDLES[f.d.id]) continue;
      const shot = R.cloneCast(turn_++); d.wait = range(1.5, 2.1); if (shot.shot === undefined) continue; d.yaw = atan2(d.x - f.x, d.z - f.z); d.body.cast(color(shot.element)); const ex = f.x - d.x, ez = f.z - d.z, m = hypot(ex, ez) || 1;
      shoot({shot: shot.shot, friend: true, target: f, x: d.x + ex / m * .6, y: ground(d.x, d.z) + 1.3, z: d.z + ez / m * .6, vx: ex / m * 26, vy: 0, vz: ez / m * 26, color: color(shot.element), size: .2});
    }
  }

  // ---------------------------------------------------------------- probability: heads or tails
  const FAR = 14;
  function stepCoins(dt) {
    const c = coins; if (!c) return; if (me.down) { if (c.up) scene.remove(c.up); coins = null; return; }
    if (c.up) { c.age += dt; const k = c.age / .8; c.up.position.set(me.x, me.y + me.up + me.sit + 2.3 + 1.7 * (1 - (2 * k - 1) ** 2), me.z); c.up.rotation.set(c.age * 21, cam.yaw, 0, 'YXZ'); if (k >= 1) { scene.remove(c.up); c.up = null; c.t = 2.2; tossed(); if (!--c.n) coins = null; } return; }
    if ((c.t -= dt) <= 0) { c.up = Powers.coin(); c.age = 0; scene.add(c.up); play('page', .4); }
  }
  /** Every creature nearby and everybody on the hero's side has luck of their own. */
  function tossed() {
    const die = Math.random; play('solved', .3); flash(me.x, me.y + 1.6, me.z, FAR, '#ffd34f', .7); let ran = 0; const well = [];
    for (const f of alive()) { if (f.under || f.rise > 0 || f.shut > 0 || gap(f, me.x, me.z, me.x, me.z) > FAR) continue; const r = R.tossFoe(f.h, die()); if (r !== 1) { if (r === 0) floater(f.x, f.y + 2.3 * f.body.root.scale.x, f.z, 'lucky', '#c8cbe0', .75); continue; } ran++; f.wind = 0; f.hunt = true; floater(f.x, f.y + 2.5 * f.body.root.scale.x, f.z, 'panics!', '#ffd34f', 1.15); spark(f.x, f.y + 1.4, f.z, '#ffd34f', 12, 2.5, .6, 3); }
    const good = (o, text, name) => { const y = ground(o.x, o.z); floater(o.x, y + 2.3, o.z, text, '#9dffb8', 1.05); spark(o.x, y + 1, o.z, '#7dffae', 18, 1.6, .9, -1.5); well.push(name); };
    if (R.tossFriend(die())) { const n = R.heal(); R.tick(0); good(me, n ? `+${n} health` : 'in perfect health', 'you'); }
    for (const m of mates) if (R.tossFriend(die())) { m.wait = min(m.wait, .2); good(m, 'refreshed', m.short); }
    for (const v of flock) if (v.hp < 100 && R.tossFriend(die())) { v.hp = min(100, v.hp + 35); good(v, '+35', v.name); }
    const who = well.length > 1 ? well.slice(0, -1).join(', ') + ' and ' + well[well.length - 1] : well[0], kind = well.length ? `The coin is kind to ${who}.` : 'The coin is kind to nobody.'; note(ran ? `${kind} ${['', 'One creature', 'Two creatures', 'Three creatures'][ran] || ran + ' creatures'} ${ran > 1 ? 'lose their' : 'loses its'} nerve.` : kind, 2.4);
  }

  function stepPower(dt) {
    if (wings && me.down) fold();
    if (doubles.length) stepDoubles(dt); stepCoins(dt);
  }
  function drawPower(dt) {
    if (wings) { const air = me.up > .15; wings.body.update(clock, air, wings.vy); me.body.root.rotation.set(air ? -min(.55, me.speed * .05) : 0, me.yaw, 0, 'YXZ'); if (air) { me.body.root.position.y += .06 * sin(clock * 3); if (Math.random() < dt * 14) spark(me.x + range(-.9, .9), me.y + me.up + range(.6, 1.6), me.z + range(-.9, .9), '#dff0ff', 1, .3, .8, 1); } }
    for (const d of doubles) { const b = d.body.root; b.position.set(d.x, ground(d.x, d.z), d.z); b.rotation.set(d.ow > 0 ? .25 : 0, d.yaw, 0); d.body.update(dt, clock + d.i, d.speed, 0, false, false); d.body.skin.opacity = F(21) < 2.5 ? .5 + .36 * sin(clock * 16) : .86; }
  }

  // ---------------------------------------------------------------- the wild ones, and how they are won
  function findDens() {
    if (below() || aboard() || trying()) return;
    for (const m of stable) { const at = !m.owned && m.regions.includes(here) && Beasts.DENS[here]?.[m.id]; if (!at) continue; const body = Beasts.mount(m.id), [x, z, yaw] = at; body.wild = true; body.root.position.set(x, ground(x, z), z); body.root.rotation.y = yaw; scene.add(body.root); dens.push({m, x, z, body, mark: nameTag(m.name, `level ${m.level}`)}); }
  }
  function besideDens() { if (me.up > 2.5) return; for (const d of dens) { const dx = me.x - d.x, dz = me.z - d.z, l = hypot(dx, dz), n = d.body.radius + (steed ? 1 : .5); if (l < n && l > .001) { me.x = d.x + dx / l * n; me.z = d.z + dz / l * n; } } }
  function drawDens(dt) {
    const busy = foes.some(f => f.hunt && !f.dead);
    for (const d of dens) { const l = hypot(me.x - d.x, me.z - d.z); d.body.root.visible = l < 75; if (l < 75) d.body.update(dt, clock, 0, 0); d.body.glad = d.m.done; const a = !busy && l < 22 && onScreen(d.x, d.body.root.position.y + d.body.seat + 1.1, d.z); if (d.mark.hidden !== !a) d.mark.hidden = !a; if (a) d.mark.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,-100%)`; }
  }
  function approach(d) {
    release(); const m = d.m, words_ = Beasts.WORDS[m.id]; play('page', .3); if (steed) climbDown(true);
    if (hero.level < m.level) { lines.push({who: m.name, text: m.lore}, {who: m.name, text: `It looks at you for a while and decides that there is no hurry. ${m.spell} is a spell of level ${m.level}.`}); return talk(); }
    const begin_ = () => { if (R.bind(m.id)) { refresh(); openBook(2); } }; if (m.done || warned['met' + m.id]) return begin_();
    warned['met' + m.id] = 1; lines.push({who: m.name, text: words_[0]}, {who: m.spell, text: `Solve ${m.proofs} hard exercises here, beside it. Then it carries you, and while you ride your ${m.element} spells do 20% more.`}); then = begin_; talk();
  }
  function bound(m) {
    dens = dens.filter(d => { if (d.m.id !== m.id) return true; flash(d.x, me.y + 1, d.z, 4, color(m.element), .9); scene.remove(d.body.root); d.mark.remove(); return false; });
    lines.push({who: m.name, text: Beasts.WORDS[m.id][2]}); then = () => { if (!steed) rideOut(); }; closeBook(); play('levelup', .5); if (state === 'play') talk();
  }
  /** Four times a second: does everybody still want to be where they are? */
  function minds() {
    if (wings?.open && !sky()) { if (!land.room(me.x, me.z)) { const p = landing(); me.x = p[0]; me.z = p[1]; } wings.open = false; wings.back = null; }
    if (steed) { const why = cannotRide(steed.m); if (why) { climbDown(true); note(why, 3); } }
    if (hero.binding) { const d = dens.find(d => d.m.id === hero.binding); if (!d || hypot(d.x - me.x, d.z - me.z) > 14) { R.bind(''); refresh(); if (d) note(d.m.done ? `The ${d.m.name} will remember what you have proved.` : `The ${d.m.name} watches you go.`, 3); } }
  }
  /** The last part of the Spells page: who carries the hero, and who might. */
  function stableRows() {
    const rows = stable.filter(m => m.owned || m.regions.some(r => BUILD[r])).map(m => {
      const nav = el('nav'), row = el('div', {className: 'spell'}, el('i'), el('b', {textContent: m.name}), nav, el('small', {textContent: m.owned ? `${m.flies ? 'Flies, and runs a little' : `Runs ${Math.round(m.speed / 100)} metres a second`}. While you ride, your ${m.element} spells do 20% more.` : `${m.regions.filter(r => BUILD[r]).map(r => PLACES[r]).join(' or ')}, level ${m.level}. ${m.done ? `${m.done} of ${m.proofs}` : m.proofs} hard exercises${m.done ? ' solved' : ''}. ${m.flies ? 'It flies. ' : ''}`}));
      row.style.setProperty('--c', color(m.element)); if (m.owned) { const on = hero.mount === m.id, b = el('button', {textContent: on ? 'Comes when you call' : 'Choose', className: 'wide' + (on ? ' on' : '')}); b.onclick = () => { if (steed && steed.m.id !== m.id) climbDown(true); R.mount(m.id); play('page', .3); refresh(); listSpells(); save(); }; nav.append(b); } return row;
    });
    return [el('p', {textContent: hero.level < 8 && !hero.mount ? 'From level 8 on, some creatures let a wizard ride them. This is where they live.' : 'Creatures that carry you. Find one, and solve hard exercises beside it. The Ride button calls the one you chose.'}), ...rows];
  }

  // ================================================================ creatures that rose from a figure
  function stepPets(dt) { if (!pets.length) return; if (F(21) <= 0) { const n = pets.length; note(n > 1 ? 'The figure fades, and your creatures go back to where they came from.' : `The figure fades, and ${pets[0].d.name} goes back to where it came from.`, 3); return leave(); } for (const p of pets) stepPet(p, dt); }
  /** It goes for the nearest creature that hunts the hero, and otherwise walks on the right, where nobody else walks. */
  function stepPet(p, dt) {
    p.born = max(0, p.born - dt * 1.3); p.wait -= dt; p.speed = 0; if (hypot(me.x - p.x, me.z - p.z) > 40) { p.x = me.x + cos(me.yaw) * 2; p.z = me.z - sin(me.yaw) * 2; keepIn(p, .5); p.body.jump?.(); }
    const far = f => hypot(f.x - p.x, f.z - p.z), f = p.wind > 0 && p.prey && !p.prey.dead ? p.prey : alive().filter(f => f.hunt && !f.under && !(f.rise > 0) && !(f.shut > 0 && RIDDLES[f.d.id]) && far(f) < 24).sort((a, b) => far(a) - far(b))[0], run = max(7.4, p.d.speed / 100), reach = f ? max(1.2, p.d.range / 100 * .8) + f.body.radius + .4 : 0;
    const walk = (x, z, v) => { const dx = x - p.x, dz = z - p.z, l = hypot(dx, dz) || 1; p.speed = v; p.x += dx / l * v * dt; p.z += dz / l * v * dt; p.yaw += turn(p.yaw, atan2(-dx, -dz)) * min(1, dt * 8); };
    if (f) {
      if (p.wind > 0) { p.yaw += turn(p.yaw, atan2(p.x - f.x, p.z - f.z)) * min(1, dt * 12); if ((p.wind -= dt) <= 0) hitBy(p, f); }
      else if (far(f) > reach || land.sees && !land.sees(p, f)) { const [x, z] = land.way && !land.sees(p, f) ? land.way(p, f) : [f.x, f.z]; walk(x, z, run); }
      else { p.yaw += turn(p.yaw, atan2(p.x - f.x, p.z - f.z)) * min(1, dt * 9); if (p.wait <= 0) { p.wind = .35; p.prey = f; } }
    } else { p.wind = 0; const s = sin(me.yaw), c = cos(me.yaw), [x, z] = land.way && !land.sees(p, me) ? land.way(p, me) : [me.x + c * (2.2 + p.body.radius + p.i * 1.6) + s * (1.4 + p.i), me.z - s * (2.2 + p.body.radius + p.i * 1.6) + c * (1.4 + p.i)], l = hypot(x - p.x, z - p.z); if (l > 1.3) walk(x, z, min(steed ? 15 : run, l * 3)); }
    const vs = sin(cam.yaw), vc = cos(cam.yaw), ox = p.x - camera.position.x, oz = p.z - camera.position.z, off = ox * vc - oz * vs, along = -ox * vs - oz * vc, wide = p.body.radius + 1.1; if (along > 0 && along < cam.far + 7 && abs(off) < wide) { p.x += vc * 4 * dt; p.z -= vs * 4 * dt; } // out of the line of sight, to the right
    const dx = p.x - me.x, dz = p.z - me.z, l = hypot(dx, dz), n = p.body.radius + .6; if (l < n && l > .001 && me.up < 1.5) { p.x = me.x + dx / l * n; p.z = me.z + dz / l * n; }
    for (const q of pets) if (q.i < p.i) { const ax = p.x - q.x, az = p.z - q.z, d = hypot(ax, az) || .01, need = p.body.radius + q.body.radius + .2; if (d < need) { p.x += ax / d * (need - d); p.z += az / d * (need - d); } } keepIn(p, .4); p.y = ground(p.x, p.z);
  }
  function hitBy(p, f) {
    p.wait = max(.9, p.d.cooldown); if (f.dead || f.under) return; const shot = R.creatureHit(p.i, f.h, Math.floor(Math.random() * 1e6)), c = color(p.d.element), dx = f.x - p.x, dz = f.z - p.z, l = hypot(dx, dz) || 1; if (shot < 0) return;
    if (p.d.range > 400) shoot({shot, friend: true, target: f, x: p.x + dx / l * (p.body.radius + .3), y: p.y + 1.2, z: p.z + dz / l * (p.body.radius + .3), vx: dx / l * 24, vy: 0, vz: dz / l * 24, color: c, size: .26});
    else if (l < p.d.range / 100 + f.body.radius + 1.4) { flash(f.x - dx / l * f.body.radius, f.y + 1, f.z - dz / l * f.body.radius, 1.2, c, .3); land1(f, shot, 0, true); }
  }
  function drawPets(dt) {
    const left = F(21); if (drawn) drawn.update(clock, min(1, left / 3)); for (const p of pets) drawPet(p, dt, left);
  }
  function drawPet(p, dt, left) {
    const b = p.body; b.root.position.set(p.x, p.y - p.born * p.born * 2.6 * b.root.scale.x, p.z); b.root.rotation.y = p.yaw; b.update(dt, clock + 7, p.speed, p.wind > 0 ? 1 - p.wind / .35 : 0, p, ground); b.skin.emissive.set('#0c4a66').multiplyScalar(left < 5 ? .5 + .5 * sin(clock * 14) : .8);
    if (Math.random() < dt * 9) spark(p.x + range(-.6, .6), p.y + range(.1, 1.8), p.z + range(-.6, .6), '#8fe3ff', 1, .3, .6, -1);
    const a = onScreen(p.x, p.y + (b.tall || 2.25) * b.root.scale.x + .3, p.z); if (p.mark.hidden !== !a) p.mark.hidden = !a; if (a) { words(p.mark.querySelector('small'), Math.ceil(left) + ' s'); p.mark.style.transform = `translate(${clamp(a[0], 64, innerWidth - 64).toFixed(1)}px,${a[1].toFixed(1)}px) translate(-50%,-100%)`; }
  }

  // ---------------------------------------------------------------- what to do next, and where
  const LAST = ['the_baron', 'the_buyers', 'the_hill', 'the_machine', 'epilogue']; // the way home comes before whatever was left undone at school
  let homes = {}, wilds = {}, follow = ''; // the quest the player chose to follow, if any
  const roams = id => Object.keys(wilds).find(r => wilds[r].includes(id) && r === here) || (wilds[goal?.q.region]?.includes(id) ? goal.q.region : Object.keys(wilds).find(r => wilds[r].includes(id)));
  /** Can this step of a quest be done in the places that exist so far? */
  const doable = g => g.event === 'solve' || g.event === 'free' || g.event === 'douse' || g.event === 'riddle' && !!R.open(haunted(g)) || (g.event === 'defeat' && (!g.target || !!roams(g.target))) || (g.event === 'talk' && !!homes[g.target] && !!R.open(homes[g.target])) || (g.event === 'travel' && !!PLACES[g.target]) || (g.event === 'attend' && !!R.open(g.target ? homes[g.target] || 'cave' : 'school'));
  /** Where the spirits are whom this step of a quest is about. */
  const haunted = g => g.target.replace('_elder', '');
  const stepOf = q => q.goals.find(g => g.done < g.count), freeing = () => hero.quests.filter(q => q.region === here).flatMap(q => q.goals).find(g => g.event === 'free' && g.done < g.count);
  function findGoal() {
    homes = {}; for (const r of ['town', 'port', 'school', 'castle', 'village', 'river', 'valley', ...Object.keys(Abroad)]) for (const p of R.people(r)) homes[p.id] = r; const lair = (id, more) => R.open(id) ? [...more, ...(R.boss(id) ? [R.boss(id)] : [])] : []; wilds = {trail: R.roaming('trail'), castle: lair('castle', R.roaming('castle')), cavern: lair('cavern', R.roaming('cavern')), ...Object.fromEntries(Realms.IDS.map(id => [id, lair(id, R.roaming(id))])), valley: lair('valley', R.roaming('valley')), cave: lair('cave', []), river: [...R.roaming('river'), R.boss('river')], ...Object.fromEntries(Object.entries(Abroad).map(([id, a]) => [id, R.open(id) ? [...R.roaming(id), a.prof, a.engine, ...(R.flag(a.free) && R.boss(id) ? [R.boss(id)] : [])] : []]))}; goal = null;
    const open = hero.quests.filter(q => { const g = stepOf(q); return g && doable(g); }), deep = !R.flag('exile') && open.find(q => q.id === 'the_cavern' || q.id === 'the_rumour'), q = (here === 'cavern' || escorting()) && deep || me.x < 12 && open.find(q => q.id === follow && q.id === 'spirits_' + here) || (land.realm || land.fires) && open.find(q => q.id === 'r_' + here || land.fires && q.id === 'cold_water') || open.find(q => q.id === follow) || hero.level <= 3 && (deep || open.find(q => q.id === 'cold_water')) || (abroad() && open.find(q => q.region === here && (!q.side || abroad().side))) || (R.flag('returned') && (open.find(q => LAST.includes(q.id) && q.region === here) || open.find(q => LAST.includes(q.id)))) || open.filter(q => !q.side)[R.flag('passage') ? 'shift' : 'pop']() || (R.flag('passage') ? open.filter(q => q.region === here).pop() : open.pop()); goal = q ? {q, g: stepOf(q)} : null;
    for (const p of folk) p.wanted = p.duel || here !== 'cave' && hero.quests.some(q => (q.ordered ? [stepOf(q)].filter(Boolean) : q.goals).some(g => g.event === 'talk' && g.target === p.id && g.done < g.count));
    land.dim?.(R.flag('dust_won') && hero.quests.some(q => q.id === 'sq_wages')); const f = land.captives && here !== 'cavern' && !land.realm && freeing(); if (f && !land.cages.some(c => c.held)) land.captives(f.count - f.done, f.done); // the quest began while the hero was here
  }
  const nearest = list => list.map(o => [o.x, o.z]).sort((a, b) => hypot(a[0] - me.x, a[1] - me.z) - hypot(b[0] - me.x, b[1] - me.z))[0] || null;
  function goalSpot() {
    if (lesson || trying() || state === 'ride') return null; if (embers()) return nearest(land.fires.filter(f => f.lit));
    if (!goal) return !R.flag('passage') || aboard() || JOURNEYS.every(a => R.flag(a.free)) ? null : below() ? wayTo('river') : abroad() ? null : here === 'river' ? wayTo('india') : wayTo('river');
    if (here === 'cavern' && deepStep() > 0) return deepSpot(); if (land.realm && goal.q.id === 'r_' + here && stage() >= 0) return realmSpot();
    const {event, target} = goal.g, to = event === 'talk' ? homes[target] : event === 'travel' ? target : event === 'attend' ? (target ? homes[target] : 'school') : event === 'free' || event === 'douse' ? goal.q.region : event === 'riddle' ? haunted(goal.g) : event === 'defeat' ? (target ? roams(target) : land.wild && land.wild.count !== 0 ? here : 'trail') : '';
    if (!to) return null;
    if (to !== here) return wayTo(to); if (below() && target !== R.boss(here)) return wayTo('river');
    if (event === 'talk') return nearest(folk.filter(p => p.id === target));
    if (event === 'attend') return nearest(folk.filter(p => p.hall && (target ? p.id === target : p.field === hero.field)));
    if (event === 'riddle') return nearest(land.haunt.list.filter(o => o.on).map(o => o.stand ? {x: o.stand[0], z: o.stand[1]} : o)); if (event === 'free') return nearest(land.cages.filter(c => c.held)); if (event === 'douse') return nearest(land.fires.filter(f => f.lit && f.kind === target));
    if (target === 'titanboa' && !alive().some(f => f.d.id === target)) return land.BELL;
    return event === 'defeat' && target ? nearest(alive().filter(f => f.d.id === target)) || land.goalAt?.(target) || null : null;
  }
  function sayGoal() {
    const next = hero.level < 10 ? `Next level: ${hero.needed - hero.experience} more experience.` : 'You have reached the last level.'; let t, s;
    if (lesson) { const left = Math.ceil(lesson.left); t = `${lesson.prof.short}: ${lesson.foe.name}`; s = lesson.on ? `Defeat ${lesson.size > 1 ? `the creatures (${lesson.size - lesson.alive} of ${lesson.size})` : 'the creature'}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left. ${R.knows(lesson.foe.id) ? (lesson.foe.shield && !hero.slots.some(s => s?.shape === lesson.foe.shield) ? `You need a ${lesson.foe.shield} spell for its shield.` : 'You know its weaknesses.') : 'Solve one exercise to understand it.'}`; }
    else if (tally) { const own = land.LANES.reduce((b, z, i) => abs(z - me.z) < abs(land.LANES[b] - me.z) ? i : b, 0); t = 'It counts:'; s = tally.digits.map((d, i) => i === own ? `[${d}]` : d).join(' '); }
    else if (organ_ && !organ_.done) { t = 'The organ:'; s = `A quiet mark every ${organ_.list.join(', and one every ')}.`; }
    else if (census_ && !census_.done) { t = 'It calls:'; s = census_.r.say + '.'; }
    else if (grind_ && !grind_.done) { t = grind_.r.title; s = grind_.r.say; }
    else if (wander_ && !wander_.done) { t = wander_.r.title; s = wander_.r.say; }
    else if (reckon_ && !reckon_.done) { t = reckon_.r.title || 'How many?'; s = reckon_.r.say; }
    else if (quiz) { t = quiz.title ? quiz.title : quiz.drawn ? 'On the sand:' : quiz.asks ? 'He asks:' : quiz.feast ? 'In the dark:' : 'Stand on a number:'; s = (quiz.said || '').replace(/([.?!])\./, '$1') + '.'; }
    else if (embers()) { const n = embers(); t = 'Sparks from the hill'; s = `${n === 1 ? 'One small fire is' : n + ' small fires are'} burning again. Go up to ${n === 1 ? 'it' : 'one'} and solve an exercise.`; }
    else if (trying()) { t = 'The Trial'; s = `Solve before the tribunal (${trial() ? trial().goals[1].done : 5} of 5)`; }
    else if (!goal && R.flag('passage')) {
const ahead = JOURNEYS.find(a => !R.flag(a.free)), port = ahead?.name.replace('The', 'the'), over = R.flag('the_end'); t = over ? 'The end' : abroad() || !ahead ? PLACES[here] : aboard() ? 'The chart' : 'The ship';
      s = over ? 'The jungle, the school and the sea stay open.' : !ahead ? `The story goes on at level 10, at home in Rio. ${next}` : hero.level < ahead.level ? `The story goes on at level ${ahead.level}, ${ahead === Abroad.india ? 'across the sea' : 'in ' + port}. ${next}` : aboard() ? 'Choose where to sail.' : abroad() ? 'The ship is waiting.' : "Zefa's boat is waiting at the landing."; }
    else if (goal) { t = goal.q.title; s = flock.length ? `Bring everybody to the town. ${flock.filter(v => v.hp > 60).length} of ${flock.length} are well` : goal.g.text + (goal.g.count > 1 ? ` (${goal.g.done} of ${goal.g.count})` : ''); } else { t = PLACES[here]; s = next; }
    const g = $('goal'); g.classList.toggle('class', !!lesson); g.classList.toggle('long', !lesson && !!quiz && s.length > 130); g.classList.toggle('ask', !lesson && !!(tally || organ_ && !organ_.done || census_ && !census_.done || reckon_ && !reckon_.done || wander_ && !wander_.done || grind_ && !grind_.done || quiz)); if (g.dataset.s !== t + s) { g.dataset.s = t + s; g.replaceChildren(el('b', {textContent: t}), s); const F = !lesson && (quiz?.riddle?.figure || grind_ && !grind_.done && grind_.figure); if (F) g.append(el('div', {className: 'ballots', innerHTML: F})); g.append(gauge.box);  clearOfGoal(); }
  }
  /** Air, warmth, or time: a bar under the task. */
  const gauge = {box: el('div', {className: 'gauge', hidden: true}, el('span'), el('div', {}, el('i'))), show(name, k) { const off = !name; if (this.box.hidden !== off) this.box.hidden = off; if (off) return; words(this.box.children[0], name); this.box.querySelector('i').style.transform = `scaleX(${clamp(k, 0, 1).toFixed(3)})`; this.box.classList.toggle('low', k < .3); }};
  function drawGuide() {
    const s = goalSpot(), g = $('guide'), d = s ? hypot(s[0] - me.x, s[1] - me.z) : 0, on = !!s && d > 5 && !folk.some(p => p.wanted && !p.mark.hidden && p.x === s[0]) && !foes.some(f => f.hunt && !f.dead); if (g.hidden === on) g.hidden = !on; if (!on) return;
    camera.updateMatrixWorld(); A.set(s[0], ground(s[0], s[1]) + 3, s[1]).applyMatrix4(camera.matrixWorldInverse); const behind = A.z > -.1; A.applyMatrix4(camera.projectionMatrix); let x = A.x, y = A.y; if (behind) { x = -x; y = -.4; const k = max(abs(x), .01); if (k < .9) x = x / k * .9; }
    x = clamp(x, -.88, .88); y = clamp(y, -.1, .58); g.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; words(g.lastElementChild, Math.round(d) + ' m');
  }

  // ---------------------------------------------------------------- doors
  function arrive(id, quiet, by) {
    const from = here; clearFlock(); clearFoes(); clearFolk(); dismiss(); fire?.removeFromParent(); show3d(id); R.calm(); R.facing('', 0); R.rest(0, here); aim = false; respawn = 0;
    calling = 0; if (land.sky) Art.nightfall(land, nightNow()); if (land.tribunal) { const q = trial(); land.tribunal.set(!!q && q.goals[0].done > 0, q ? q.goals[1].done : 0); }
    stand(trying() ? 'court' : by || from); music(land.music); if (!quiet) note(land.warn > R.hero().level ? `${land.name}. Dangerous below level ${land.warn}.` : land.name, land.warn > R.hero().level ? 5 : 3);
    hero = R.hero(); haunts(true); land.enter?.(R.flag, R.boss(id), !!(hero = R.hero()) && !!coldWater()); if (id === 'school' && stepIs('the_hill', 0)) lines.push(...R.intro('the_hill')); R.notify('travel', id); hero = R.hero(); if (land.captives && id !== 'cavern' && !land.realm) { const f = freeing(); land.captives(f ? f.count - f.done : 0, f ? f.done : 0); }
    if (id === 'cavern') deepArrive(); if (land.realm) realmArrive(); if (land.fires) lightFires(); if (escorting()) muster(from === 'cavern'); gather(); refresh(); populate(); hear(); if (id === 'school' && !quiet && !R.sat() && !trying()) note('The bell rings. The olympiad of the day is about to begin in the courtyard.', 5); if (land.seat && !quiet && !R.sat() && abroad() && !lines.length && hero.level >= (land.warn || 0)) then_ring(id); if (lines.length && state === 'play') talk(); save();
  }
  /** Puts the hero where one comes in from another place, with the camera behind. */
  function stand(by) {
    const [x, z, yaw] = by === 'court' ? land.tribunal.stand : land.entry[by] || land.entry['']; me.x = x; me.z = z; me.yaw = cam.yaw = yaw; me.up = me.vy = me.roll = 0; me.y = ground(x, z); endPowers(); if (steed) { Object.assign(steed, {fly: false, vx: 0, vz: 0, vy: 0, yaw, safe: [x, z]}); if (cannotRide(steed.m)) climbDown(true); }
    cam.x = me.x + sin(cam.yaw) * 5.8; cam.z = me.z + cos(cam.yaw) * 5.8; cam.y = me.y + 3; cam.pitch = .2;
  }
  /** Through a door: it gets dark, the place changes, and it gets light again. */
  const go = (id, by) => fade(() => { arrive(id, false, by); if (by === 'cart') note(pick(['You ride on top of the flour. The mule knows the way, and nothing in the jungle wants flour.', 'A long way round, and a slow one, and not one creature on it.', 'Corollary stops twice to look at a flower. Then you are there.']), 4); });
  function fade(change, wait = 420) { release(); state = 'door'; $('prompt').hidden = true; $('dark').style.transition = 'opacity .35s'; $('dark').style.opacity = 1; setTimeout(() => { if (state !== 'door') return; state = 'play'; change(); $('dark').style.opacity = 0; setTimeout(() => { $('dark').style.transition = ''; }, 400); }, wait); }

  // ---------------------------------------------------------------- the trial, and the night after it
  let asked = false; // the headmaster has said what is at stake
  const trial = () => hero?.quests.find(q => q.id === 'the_trial'), trying = () => !!land.tribunal?.on;
  // what the tribunal says to each answer that holds, and what João says to one that does not
  const HEARD = [['Helena Duarte', 'You stopped to think, and in the right place. A machine does not know where the difficult part is.'], ['Carolina', 'That is how one of mine thinks. I should know, I spent a term on it.'], ['Baltasar Couto', 'Anybody can be lucky three times.'], ['Sergio', 'Four in a row, with twenty answers to choose from. If this is luck, it is one chance in a hundred and sixty thousand.'], ['João da Silva', 'Remarkable. One would almost think that it had been rehearsed.']];
  function sitDown() {
    fade(() => {
      asked = false; land.tribunal.set(true); R.notify('talk', 'lucas'); hero = R.hero(); stand('court'); gather(); refresh();
      lines.push({who: 'Baltasar Couto', text: 'The tribunal sits. The charge: that the spells of {name|this student} come out of a machine.'}, {who: 'João da Silva', text: 'I take no pleasure in this. But I know what such a machine can do. I have read about them.'}, ...R.intro('the_trial'), {who: 'Headmaster Lucas', text: 'Then let us see it. Five exercises, here, in front of everyone. Take the time you need.'}, ...R.lines()); save(); talk();
    });
  }
  /** The sentence is spoken: nobody waits for the morning. */
  function flee() {
    fade(() => { land.tribunal.set(false); arrive('trail', true, 'school'); note('That night', 4); save();
      lines.push({who: 'The Grimoire', text: 'Keep the light low. Those lanterns on the path are not looking for mushrooms.'}, {who: 'The Grimoire', text: 'They carry a list, and the first name on it is {name|yours}. You can fight them or run past them. Through the town, and down to the river.'}); talk(); }, 1500);
  }

  // ---------------------------------------------------------------- the ferry bell, and the way across
  let calling = 0, ride = null;
  const riverStep = () => { const q = hero.quests.find(q => q.id === 'the_river'); return q ? q.goals.findIndex(g => g.done < g.count) : -1; };
  const ACT = {haunt: a => !lesson && land.haunt.ready(a.i), douse: a => land.fires[a.i].lit, mask: a => a.door === faces && a.door === (land.realm ? stage() : deepStep() - 1), contest: () => !lesson, ring: () => riverStep() === 2 && !calling && !foes.some(f => f.d.boss), sail: () => !!R.flag('passage'), row: () => true, chart: () => !!R.flag('passage'), down: () => abroad() ? bossOf() === abroad().engine || !!R.flag(abroad().free) : !!due() || !!R.flag(here === 'castle' ? 'supply_cut' : 'victory'), face: () => !!due() && !bout, up: () => true, wake: a => (!a?.boss || a.boss === bossOf()) && stepIs(beastOf()?.quest, beastOf()?.step ?? 2) && !foes.some(f => f.d.boss)};
  // ---------------------------------------------------------------- the village on fire: no spell helps, and every right answer puts one flame out
  const FACING = {road: 'A fire on the road', house: 'A fire at a door', field: 'A fire in the maize'}, FIRST = {road: 'You cannot get past the fire on the road. Put that out first.', house: 'The houses first. There are people inside.', field: 'Only the maize is still burning, further up the hill.'};
  const coldWater = () => hero.quests.find(q => q.id === 'cold_water'), blazeStep = () => { const g = coldWater() && stepOf(coldWater()); return g?.event === 'douse' ? g.target : ''; };
  /** How many small fires the wind has brought back, here, after the village was saved. */
  const embers = () => land.fires && !coldWater() ? land.fires.filter(f => f.lit).length : 0;
  /** After a night in a bed there are sparks from the hill again, until somebody finds out what makes them. */
  function newSparks() { if (!R.flag('water_saved') || R.flag('victory')) return; const all = Village.FIRES.map((_, i) => i).filter(i => i > 4), out = []; while (out.length < 6) out.push(...all.splice(Math.floor(Math.random() * all.length), 1)); deed('embers', out); }
  /** What burns when the hero comes in: the count is in the quest, which ones it was is in the hero's own notes. */
  function lightFires() {
    const q = coldWater(), known = deeds.out || []; let lit = R.flag('victory') ? [] : (deeds.embers || []).filter(i => land.fires[i]);
    if (q) { lit = []; for (const g of q.goals) if (g.event === 'douse') { const all = land.fires.map((f, i) => i).filter(i => land.fires[i].kind === g.target).sort((a, b) => known.includes(b) - known.includes(a)); lit.push(...all.slice(g.done)); } }
    land.light(lit); prowl(); if (q && !deeds.smoke) { deed('smoke', true); lines.push({who: 'Pipa', text: 'Over here! Behind the fire! We are all behind the fire!'}, {who: 'The Grimoire', text: 'Three across the road, and no way round. Go up to one, open me, and give it a right answer. It hates that.'}, {who: 'Pipa', text: 'And mind the trees! The fire has driven everything out of the forest, and it is all in a terrible mood!'}); }
  }
  /** What the fire drives out of the forest: three at a time while the village burns, two when there are only sparks, none in quiet days. */
  function prowl() { land.wild.count = blazeStep() ? 3 : embers() ? 2 : 0; if (land.wild.count) { respawn ||= 12; return; } for (const f of foes) if (!f.dead) { flash(f.x, f.y + 1, f.z, 1.6, '#e8f0ff', .5); R.remove(f.h); vanish(f); } foes = []; target = null; respawn = 0; }
  /** Smoke and shouting draw whatever is nearest. */
  function draw_() { if (!land.wild.count || alive().some(f => f.hunt) || Math.random() < .3) return; populate(); const f = alive().filter(f => hypot(f.x - me.x, f.z - me.z) < 44).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; if (f) { f.hunt = true; f.wait = 1; if (!warned['drawn' + f.h]) { warned['drawn' + f.h] = 1; floater(me.x, me.y + 2.3, me.z, 'something is coming', '#ff8a6a', 1.6); } } }
  /** The quest may begin while the hero is on the trail, or in the village itself. */
  let ablaze = false;
  function stepVillage() { const on = !!coldWater(); if (on === ablaze) return; ablaze = on; if (!on && land.fires && R.flag('water_saved')) return fade(() => { land.enter(R.flag, '', false); lightFires(); gather(); refresh(); note('It takes them the rest of the day, and everybody helps. In the evening every house has a roof again.', 6); }); if (here !== 'trail' && !(on && land.fires)) return; land.enter(R.flag, '', on); if (on && land.fires) { play('thunder', .7); me.bumped = .4; R.notify('travel', 'village'); hero = R.hero(); lightFires(); gather(); refresh(); populate(); if (lines.length) talk(); } }
  function faceFire(a) {
    const f = land.fires[a.i], k = blazeStep(); if (coldWater() && f.kind !== k) return note(k ? FIRST[k] : 'It is over. Tell Dona Generosa.', 4);
    if (reeling) return note('The heat has taken your breath away. A few seconds.', 2); release(); facing = f; me.yaw = atan2(me.x - f.x, me.z - f.z); openBook();
  }
  const THEN = {road: [['Pipa', 'It is open! Quick, the houses! There are people behind four of the doors, and they cannot get out!']], house: [['Zebedeu', 'Everybody is out. I have counted, and then I have counted the goats. Now the maize, up there on the hill! We have to eat that until June.']], field: [['Filó', 'That was the last one! Listen. Do you hear that? No. Nor do I. Go and tell Dona Generosa. She will say that she knew it.']]};
  function quench(f) {
    const i = land.fires.indexOf(f), kind = f.kind, quest = !!coldWater(); land.douse(i); play('fizzle', .5); hiss(); for (let k = 0; k < 9; k++) spark(f.x + range(-1, 1), ground(f.x, f.z) + .3 + k * .28, f.z + range(-1, 1), k % 3 ? '#dff4ff' : '#8fd0ff', 9, 2.4, 1.5, -1.6); flash(f.x, ground(f.x, f.z) + 1, f.z, 2.6, '#bfe8ff', .6);
    if (quest) { deed('out', [...new Set([...(deeds.out || []), i])]); if (blazeStep() !== kind) { play('levelup', .35); lines.push(...THEN[kind].map(([who, text]) => ({who, text}))); talk(); } } else { deed('embers', (deeds.embers || []).filter(k => k !== i)); if (!embers()) { lines.push({who: 'Zebedeu', text: 'All out. My bucket thanks you. It will be the same after the next night, I am afraid, whenever that hill has one of its moods.'}); talk(); } }
    refresh(); prowl(); draw_(); save();
  }
  function flareUp(f) { draw_(); land.flare(land.fires.indexOf(f)); play('thunder', .3); me.bumped = .3; const a = atan2(me.x - f.x, me.z - f.z), o = {x: me.x + sin(a) * 1.2, z: me.z + cos(a) * 1.2}; keepIn(o, .35); me.x = o.x; me.z = o.z; spark(f.x, ground(f.x, f.z) + 1.4, f.z, '#ff9a3a', 60, 6, 1, 3); note(`Not so, and the fire flares up. The answer was ${exercise.pretty[exercise.key]}.`, 5); }
  // ---------------------------------------------------------------- the spirits of the river, and of everywhere else: nobody can hit them, and every one of them wants a riddle answered
  const hauntQuest = () => land.haunt && hero.quests.find(q => q.id === land.haunt.tale.quest), hauntStep = () => { const q = hauntQuest(), g = q && stepOf(q); return g?.event === 'riddle' && haunted(g) === here ? g : null; };
  /** Who is about here just now: those who have not been answered yet, or the oldest one, who stays and has one riddle a day. */
  function haunts(fresh) {
    const H = land.haunt; if (!H) return; if (fresh) for (const o of H.list) { o.hailed = false; if (o.held) { o.held.free = 0; o.held.g.visible = o.held.ring.visible = false; } }
    const g = hauntStep(), known = deeds['sp.' + here] || []; H.show(g ? (g.target === here ? H.list.filter(o => !o.elder && !known.includes(o.i)).map(o => o.i).slice(0, g.count - g.done) : H.list.filter(o => o.elder).map(o => o.i)) : R.flag(H.tale.quest + '_rest') && !deeds['day.' + here] ? H.list.filter(o => o.elder).map(o => o.i) : []);
  }
  /** One hears them before one sees them. */
  function stepHaunt() { const H = land.haunt; if (!H || state !== 'play' || lesson || noteLeft > 1.5) return; const o = H.list.find(o => o.on && !o.hailed && o.k > .3 && hypot(o.x - me.x, o.z - me.z) < 14); if (!o || alive().some(f => f.hunt)) return; o.hailed = true; note(hauntStep() ? o.hail : `${o.n} is here again, and has thought of something for you.`, 7); play('dodge', .25); }
  let lastRiddle = '';
  function askSpirit(i) {
    const H = land.haunt, s = H.list[i], g = hauntStep(); release(); me.yaw = atan2(me.x - s.x, me.z - s.z); noteLeft = min(noteLeft, .01);
    if (s.elder && g && !deeds['met.' + here]) { deed('met.' + here, true); lines.push({who: s.n, text: s.greet}); then = () => askSpirit(i); play('page', .3); return talk(); }
    const q = Spirits.ask(s, lastRiddle); lastRiddle = q.kind; const big = s.b.tall / 2, c = s.look.eye || s.look.c;
    askLock({...q, who: s.elder && g ? `${s.n}: ${['the first', 'the second', 'the last'][min(2, g.done)]} riddle` : s.n, done() {
      const r = R.riddle(Spirits.target(here, s.elder)), more = s.elder && g && g.done + 1 < g.count; play(r > 1 ? 'levelup' : 'solved', .5); flash(s.x, s.y + big, s.z, 3, c, .8); for (let k = 0; k < 6; k++) spark(s.x + range(-.6, .6), s.y + .4 + k * .45, s.z + range(-.6, .6), k % 2 ? '#ffffff' : c, 9, 1.8, 1.6, -1.2);
      if (r) floater(me.x, me.y + 2.4, me.z, '+3 experience', '#ffe08a', 1.1); if (!s.elder) { deed('sp.' + here, [...new Set([...(deeds['sp.' + here] || []), i])]); H.free(i); }
      lines.push({who: s.n, text: q.yes}); if (more) then = () => askSpirit(i); else if (g) lines.push({who: s.n, text: s.off}); else { const [k, what] = pick([[0, 'a potion'], [1, 'a bar of chocolate']]), got = R.gift(k); lines.push({who: s.n, text: got ? `Here is ${what}. Somebody lost it in the water, and nobody is looking for it. Sleep, and come back.` : 'I had a present for you, but your bag is full. Sleep, and come back.'}); deed('day.' + here, true); }
      lines.push(...R.lines()); if (r > 1) { refresh(); note(`Level ${hero.level}`, 4); flash(me.x, me.y + 1, me.z, 6, schoolColor(), 1); chapter().catch(() => {}); } refresh(); save(); talk(); },
    miss(n) { const pain = min(Math.ceil(F(0)) - 1, Math.round(F(1) * .12)); play('thunder', .3); flash(s.x, s.y + big, s.z, 2.6, c, .5); H.away(i, 4); if (pain > 0) blow({x: s.x, z: s.z, h: 0, dead: 1}, pain); note(`${q.no(n)} ${pick(['It laughs, and is gone. Wait a moment: it will be back, with another one.', 'Cold water runs down your neck. It comes back in a moment, with a new riddle.', 'It shakes its head, and blows out like a candle. Only for a moment.'])}`, 9); }});
  }

  /** What sleeps in this land. In the open sea there are three, one after the other. */
  const beastOf = () => { const a = abroad(); return a?.beasts ? a.beasts[bossOf()] : a?.beast; };
  const stepIs = (id, n) => { const q = hero.quests.find(q => q.id === id); return !!q && q.goals.findIndex(g => g.done < g.count) === n; };
  /** Whom the story wants the hero to face here and now, at home in Rio. */
  const due = () => { const id = Home[R.boss(here)] ? R.boss(here) : ''; return id && !foes.some(f => f.d.boss) && hero.quests.some(q => stepOf(q)?.target === id) ? id : ''; };
  /** The book speaks up, once each, if the hero has no spell of the shape that breaks a great shield. */
  function lacks(shape, what) {
    const it = shape === 'control' ? 'control spell' : shape, speak = (key, text) => { if (warned[key]) return false; warned[key] = 1; lines.push({who: 'The Grimoire', text}); talk(); return true; };
    if (!hero.known.some(s => s.weapon && s.shape === shape)) return speak('none' + shape, `Wait. ${what} everything away until a ${it} has broken through, and you have not learned one. Solve a few more exercises, and I will find you one.`);
    return !hero.slots.some(s => s?.shape === shape) && speak('slot' + shape, `Wait. ${what} everything away until a ${it} has broken through. You know one, but it is not on any of your four buttons.`);
  }
  function ring() {
    if (lacks('burst', 'Her scales turn')) return;
    release(); for (const f of foes) if (!f.dead) { R.remove(f.h); vanish(f); } foes = []; target = null; respawn = 0; calling = 3.2; land.call(true); toll(); note('The bell goes out over the water. Everything else falls silent.', 3); nearby();
  }
  function stepCall(dt) {
    if (!calling) return; const was = calling; calling = max(0, calling - dt); const [x, z] = [land.BELL[0] + 9, land.BELL[1] + 9];
    if (was > 1.8 && calling <= 1.8) toll(.3); if (calling < 1.8) { me.bumped = .08; spark(x + range(-4, 4), .1, z + range(-3, 3), '#e6f4f2', 4, 4, .8, 6); }
    if (!calling) { const f = summon('titanboa', x, z); f.rise = 1; f.sink = 6; f.hunt = true; f.wait = 1.6; f.yaw = atan2(f.x - me.x, f.z - me.z); flash(x, .5, z, 6, '#dff2ee', .8); play('thunder', .9); target = f; music('boss'); note(`${f.d.name}. ${f.d.lore.split('. ').slice(0, 2).join('. ')}.`, 4); }
  }
  const SAID = [[1.2, 'Zefa: “Sit down. Do not rock the boat.”'], [6.5, 'Zefa: “And do not look at how long she is.”'], [13, 'You look.'], [17.5, 'Zefa: “Forty years. She is only asleep, I think. We will not check.”'], [24, 'Behind you, the lanterns on the bank go out one by one.'], [29, 'The sun comes up out of the sea, and in front of it there is a ship.']], AGAIN = [[1.2, 'Zefa: “You again. Good. Sit down.”']];
  function sail() {
    fade(() => { clearFoes(); land.still(); land.board(true); gather(); folk = folk.filter(p => p.id !== 'zefa' || (scene.remove(p.body.root), p.mark.remove(), false)); aim = false; target = null; state = 'ride'; const first = !deeds.sailed; ride = {t: 0, all: first ? 36 : 16, say: [...(first ? SAID : AGAIN)], first}; stepRide(0); cam.yaw = me.yaw + .5; stepCamera(1); $('prompt').hidden = false; words($('prompt'), 'Skip the crossing'); }, 700);
  }
  function stepRide(dt) {
    ride.t += dt; const k = min(1, ride.t / ride.all), e = k * k * (3 - 2 * k), p = land.sail(.001 + e * .998); me.x = p.x; me.z = p.z; me.y = land.boat.position.y - .3; me.yaw = p.yaw; me.up = me.roll = me.speed = 0;
    const s = sin(p.yaw), c = cos(p.yaw); mates.forEach((m, i) => { const o = [1.7, -1.5, -2.6][i]; m.x = p.x - s * o; m.z = p.z - c * o; m.yaw = p.yaw; m.speed = 0; });
    if (cam.free <= 0) { cam.yaw += turn(cam.yaw, p.yaw - (k < .75 ? .75 * sin(k / .75 * PI) : 0)) * min(1, dt * .8); cam.pitch += (.2 - cam.pitch) * min(1, dt); }
    while (ride.say.length && ride.say[0][0] <= ride.t) note(ride.say.shift()[1], 4.4);
    if (k >= 1) climbAboard();
  }
  /** The end of the crossing: up the ladder, and aboard. */
  function climbAboard() {
    const first = ride.first; ride = null; deed('sailed', true);
    fade(() => { land.sail(1); land.board(false); land.moor(0); stand('ship'); gather(); refresh(); save(); note('Aboard', 3);
      if (first) lines.push({who: 'Captain Marina Salgado', text: 'So you are {name|the student}, and they have shut the gate on you. I have carried two bishops and a piano, but never a mathematician with a price on their head.'}, {who: 'Captain Marina Salgado', text: 'I carry nobody who did not ask to come, and I hand over nobody who did. That is the whole law on this deck.'}, {who: 'The Grimoire', text: 'I have more chapters than the ones you know, and they were not written in one country. João has been writing to professors in all of them.'}, {who: 'Captain Marina Salgado', text: 'The chart is on the table. When you are ready, we follow his letters.'}, {who: '', text: 'End of the first part. The chart on the table leads across the sea. The river, the town, the trail and the castles stay open.'}); talk(); }, 900);
  }
  function row() { fade(() => { land.moor(0); clearFoes(); stand('safe'); gather(); populate(); refresh(); save(); note('Back at the landing', 2.5); }, 700); }

  // ---------------------------------------------------------------- the chart on the captain's table, and the journeys
  let chart = null, trip = null;
  function openChart() {
    if (alive().some(f => f.hunt)) return note('Not while you are being hunted.'); release(); state = 'chart'; play('page', .5); $('chart').hidden = false; $('chart').scrollTop = 0; $('prompt').hidden = true;
    if (!chart) { chart = Chart.map(); $('map').append(chart.svg); }
    const home = here !== 'river'; const ahead = goal && !home && (Abroad[goal.q.region]?.side || Realms.TALES[goal.q.region]) ? Realms.TALES[goal.q.region]?.hub || goal.q.region : MAIN.find(id => !R.flag(Abroad[id].free)) || MAIN[MAIN.length - 1]; chart.course(home ? here : ahead, home); $('chartsay').textContent = home ? 'Captain Salgado keeps one hand on the chart and one on the lamp. “Where to?”' : JOURNEYS.every(a => R.flag(a.free)) ? '“Six ports, six machines, none of them running,” says Captain Salgado. “His last letters were posted at home. But the wind is good, if you want to see your friends’ houses.”' : `João da Silva's letters are pinned along the coasts. “Where ${JOURNEYS.some(a => R.flag(a.free)) ? 'next' : 'do we begin'}?” asks Captain Salgado.`;
    const go_ = (to, title, more) => { const b = el('button', {className: 'do' + (home || to === ahead ? ' red' : ''), onclick: () => voyage(to, home), onpointerenter: () => { if (state === 'chart' && !home) chart.course(to, false); }}, title, el('small', {textContent: more})); return b; }, P = Chart.PORTS;
    $('ports').replaceChildren(...(home ? [go_('river', 'Sail home to Rio', 'Back to the ship off the river')] : Object.entries(P).map(([id, p]) => go_(id, `Sail to ${p.name.replace('The', 'the')}`, hero.level < p.level ? `${p.from}. Dangerous below level ${p.level}, and its story begins there` : p.from))), el('button', {className: 'do soft', textContent: home ? 'Stay here' : 'Not yet', onclick: closeChart}));
    $('chartlater').hidden = !Chart.LATER.length; $('chartlater').textContent = `Also marked, with no route drawn yet: ${Chart.LATER.join(', ')}.`;
  }
  function closeChart() { $('chart').hidden = true; if (state === 'chart') state = 'play'; nearby(); }
  function voyage(to, home) {
    if (state !== 'chart') return; const id = home ? here : to, key = 'sea.' + id; chart.course(id, home); const first = !home && !deeds[key], p = Chart.PORTS[id]; deed(key, true); play('page', .4); toll(.25);
    state = 'voyage'; music('travel'); trip = {to, t: 0, all: first ? 17 : 7, say: first ? [...p.say] : [home ? p.back[Math.random() < .5 ? 0 : 1] : p.say[3]].map(([, s]) => [.4, s])}; $('chartsay').textContent = ''; $('chartlater').hidden = true;
    $('ports').replaceChildren(el('button', {className: 'do soft', textContent: 'Skip the voyage', onclick: land_})); $('chart').scrollTop = 0;
  }
  function stepTrip(dt) {
    trip.t += dt; const k = min(1, trip.t / trip.all); chart.sail(max(.004, k * k * (3 - 2 * k))); while (trip.say.length && trip.say[0][0] <= trip.t) $('chartsay').textContent = trip.say.shift()[1]; if (k >= 1) land_();
  }
  /** The anchor falls. */
  function land_() { if (!trip) return; const {to} = trip; trip = null; fade(() => { $('chart').hidden = true; R.nap(); arrive(to, false, to === 'river' ? 'ship' : ''); }, 600); }

  // ---------------------------------------------------------------- the professors abroad, and what is under their schools
  let bout = null; // the ring, while a duel lasts
  function challenge() {
    const a = abroad(); if (lacks(...a.duelNeeds)) return; release(); lines.push(...a.dare); then = duel; talk();
  }
  /** On the yard of the valley the hero calls them down, one after the other. */
  function face() { const id = due(), b = Home[id]; if (!b || lacks(...b.needs)) return; release(); if (!warned[id + 'dare']) { warned[id + 'dare'] = 1; lines.push(...b.dare); } then = () => { land.rise(id); duel(id); }; talk(); }
  function duel(id) {
    for (const f of foes) if (!f.dead) { R.remove(f.h); vanish(f); } foes = []; respawn = 0; const h = land.lawn, x = h.x + 6, z = h.z; bout = h; h.light(true); folk = folk.filter(p => !p.duel || (scene.remove(p.body.root), p.mark.remove(), false));
    if (hypot(me.x - h.x, me.z - h.z) > School.ARENA - 1.5 || me.x > h.x) { flash(me.x, me.y + 1, me.z, 1.4, '#ffd98a'); stand('duel'); }
    const f = summon(id || abroad().prof, x, z); f.hunt = true; f.wait = 1.8; f.yaw = atan2(x - me.x, z - me.z); target = f; flash(x, f.y + 1, z, 2.2, '#fff1c4', .6); play('thunder', .4); music('boss'); note(`${f.d.name}. ${f.d.lore}`, 3); nearby(); sayGoal();
  }
  function down() {
    const a = abroad(), engine = bossOf() === a.engine; if (engine && lacks(...a.engineNeeds)) return; if (engine && a.lock && !deeds['lock.' + here]) return askLock(a.lock);
    fade(() => {
      clearFoes(); stand('down'); land.freed(!engine); gather(); note(a.under, 2.5); nearby(); if (!engine) return music('school');
      const f = summon(a.engine, land.ENGINE[0], land.ENGINE[1]); f.hunt = true; f.wait = 2.6; f.yaw = PI / 2; target = f; music('boss');
if (!warned[a.engine + 'below']) { warned[a.engine + 'below'] = 1; lines.push(...a.below); talk(); }
    }, 600);
  }
  /** At home: through the great door of the castle, or in behind the waterfall. */
  function descend() {
    const id = due(), b = Home[id]; if (b?.needs && lacks(...b.needs)) return;
    fade(() => { clearFoes(); stand('down'); land.freed(!id || id === 'joao'); gather(); note(here === 'castle' ? Home.barao.under : Home.joao.under, 2.5); nearby(); if (!id) return music('school'); rises(id); }, 600);
  }
  function rises(id) {
    const first = !warned[id + 'below'], b = Home[id], [x, z] = id === 'joao' ? [316, 0] : land.ENGINE, f = summon(id, x, z); warned[id + 'below'] = 1; f.hunt = true; f.wait = 2.6; f.yaw = PI / 2; target = f; music('boss'); if (id === 'joao') flash(x, 1, z, 2.4, '#c79aff', .6);
    lines.push(...(first ? id === 'machine_rio' ? R.intro('the_machine') : b.below : b.again || [])); refresh(); if (lines.length) talk();
  }
  function up() { fade(() => { clearFoes(); stand('up'); gather(); populate(); refresh(); music(land.music); }, 500); }
  /** What happens when one of the great ones falls. */
  const fallen = {
    prof: (f, a) => { if (bout) { bout.light(false); bout = null; } endQuiz(); clearBlasts(); spark(f.x, f.y + 1.4, f.z, '#fff6da', 60, 6, 1.6, 4); return () => { gather(); lines.push(...a.beaten); refresh(); talk(); }; },
    engine: f => { clearBlasts(); for (let i = 0; i < 4; i++) flash(f.x - range(0, 2), range(.6, 4), f.z + range(-2.5, 2.5), range(2.5, 4.5), i % 2 ? '#ff8a2b' : '#ffe6a8', .6 + i * .25); spark(f.x - 1, 2.5, f.z, '#ffb02e', 80, 9, 1.4, 6); play('thunder', .8); me.bumped = .8; land.freed(true); f.dead = 1; return () => { gather(); refresh(); nearby(); }; },
    yinglong: f => { clearBlasts(); land.storm(false); for (let i = 0; i < 3; i++) bolt(new T.Vector3(f.x + range(-4, 4), 18, f.z + range(-4, 4)), new T.Vector3(f.x, f.y + 1, f.z), '#dfe6ff', .16); spark(f.x, f.y + 1, f.z, '#ffe38c', 70, 7, 1.5, 2); play('thunder', .8); return () => { refresh(); nearby(); }; },
    orochi: f => { clearBlasts(); land.storm(false); for (let i = 0; i < 8; i++) spark(f.x + cos(i * PI / 4) * 3, f.y + 1.4, f.z + sin(i * PI / 4) * 3, i % 2 ? '#a9b8ec' : '#ffe38c', 16, 6, 1.4, 4); flash(f.x, f.y + 1.6, f.z, 5, '#dff2ff', .8); play('thunder', .8); return () => { refresh(); nearby(); }; },
    apep: f => { clearBlasts(); quiz = null; for (const b of land.bowls) { b.set(true); tube(new T.Vector3(b.x, ground(b.x, b.z) + 1.6, b.z), new T.Vector3(f.x, f.y + 2, f.z), .14, '#ffe08a', .7); } land.storm(false); for (const b of land.bowls) { b.set(true); b.tag.visible = true; } flash(f.x, f.y + 2, f.z, 8, '#fff0b8', 1); floater(f.x, f.y + 5, f.z, '63/64, and you were the missing one', '#ffe08a', 1); spark(f.x, f.y + 2, f.z, '#ffd98a', 80, 8, 1.6, 2); play('thunder', .8); return () => { refresh(); nearby(); }; }};
  fallen.dragon_harz = f => { clearBlasts(); quiz = null; land.storm(false); flash(f.x, f.y + 3, f.z, 7, '#fff0d8', 1); for (let i = 0; i < 10; i++) spark(f.x + cos(i * PI / 5) * 3, f.y + 2, f.z + sin(i * PI / 5) * 3, i % 2 ? '#cfe6ff' : '#ff9a3a', 14, 6, 1.5, 3); play('thunder', .8); return () => { refresh(); nearby(); }; };
  fallen.hessian = f => { clearBlasts(); quiz = null; land.storm(false); flash(f.x, f.y + 2, f.z, 5, '#ffe0a0', .8); spark(f.x, f.y + 2, f.z, '#ff9a3a', 70, 7, 1.5, 4); play('thunder', .7); return () => { refresh(); nearby(); }; };
  fallen.bida = f => { clearBlasts(); quiz = null; land.storm(false); flash(f.x, f.y + 2, f.z, 7, '#ffe6a0', 1); for (let i = 0; i < 12; i++) spark(f.x + cos(i * PI / 6) * 3, f.y + 1.6, f.z + sin(i * PI / 6) * 3, '#f0b93a', 14, 7, 1.6, 6); play('thunder', .8); return () => { refresh(); nearby(); }; };
  fallen.medusa = f => { clearBlasts(); quiz = null; land.copies(null); land.storm(false); flash(f.x, f.y + 2, f.z, 6, '#f0ffe0', 1); spark(f.x, f.y + 2, f.z, '#e6dfd0', 80, 7, 1.6, 6); play('thunder', .8); return () => { refresh(); nearby(); }; };
  fallen.zmey_gorynych = f => { clearBlasts(); quiz = null; land.storm(false); flash(f.x, f.y + 3, f.z, 7, '#ffe0b0', 1); for (let i = 0; i < 10; i++) spark(f.x + cos(i * PI / 5) * 3, f.y + 2, f.z + sin(i * PI / 5) * 3, i % 2 ? '#a8ffc8' : '#ff9a3a', 14, 6, 1.5, 3); play('thunder', .8); return () => { refresh(); nearby(); }; };
  fallen.tiamat = f => { clearBlasts(); quiz = null; land.storm(false); flash(f.x, f.y + 3, f.z, 7, '#c8fff4', 1); for (let i = 0; i < 10; i++) spark(f.x + cos(i * PI / 5) * 3, f.y + 2, f.z + sin(i * PI / 5) * 3, i % 2 ? '#a8fff4' : '#ffe08a', 14, 6, 1.5, 3); play('thunder', .8); return () => { refresh(); nearby(); }; };
  /** One of the three in the open sea. The next one is not far. */
  fallen.deep = f => {
    const id = f.d.id, tone = {kraken: '#d8c8ff', storm_dragon: '#e8ecff', leviathan: '#c8fff4'}[id]; f.bare = false; clearBlasts(); endQuiz(); land.storm(false); flash(f.x, f.y + 3, f.z, 7, tone, 1); for (let i = 0; i < 12; i++) spark(f.x + cos(i * PI / 6) * 3, f.y + 1.6, f.z + sin(i * PI / 6) * 3, i % 2 ? tone : '#ffe08a', 14, 6, 1.6, 3); play('thunder', .8);
    return () => { land.enter(R.flag, R.boss(here)); gather(); refresh(); nearby(); const text = abroad().beasts[id].then, tell = () => text && note(text, 6); if (lines.length) { then = tell; talk(); } else tell(); };
  };
  fallen.home = f => { const id = f.d.id; if (bout) { bout.light(false); bout = null; } endQuiz(); clearBlasts(); spark(f.x, f.y + 1.4, f.z, '#fff6da', 60, 6, 1.6, 4); return () => { land.enter?.(R.flag, R.boss(here)); gather(); lines.push(...(Home[id].beaten || [])); refresh(); if (lines.length) talk(); }; };
  fallen.machine_rio = f => { const after = fallen.engine(f); endQuiz(); return () => { after(); rises('joao'); }; };
  const FALLEN = Object.fromEntries([...['kraken', 'storm_dragon', 'leviathan'].map(id => [id, fallen.deep]), ...['barao_pedra_morta', 'diretor_crane', 'senador_montenor', 'barao', 'joao'].map(id => [id, fallen.home]), ['machine_rio', fallen.machine_rio],...Object.values(Abroad).flatMap(a => [[a.prof, f => fallen.prof(f, a)], [a.engine, fallen.engine]]), ['yinglong', fallen.yinglong], ['orochi', fallen.orochi], ['apep', fallen.apep], ['dragon_harz', fallen.dragon_harz], ['hessian', fallen.hessian], ['bida', fallen.bida], ['medusa', fallen.medusa], ['zmey_gorynych', fallen.zmey_gorynych], ['tiamat', fallen.tiamat]]);

  // ================================================================ the cavern of the Lord of Lies (cavern.js, logic.js), and the way home with six people
  const LOOK_ = [1, 2, 0, 6, 3, 4];
  /** Who sits in the cages: what they say when the lock breaks, what they shout when they are hurt, and where they stand in the town afterwards. Two of them have to be gone by the morning. */
  const KIN = [['Amaro', 'Amaro, from the river lane. I went for water, and the rock called me by my name. Did you see my bucket?', 'Help!', [13.4, -7.6, 8, 0], 'The new bucket leaks. I do not complain. I carry it past that hole every day, and I sing, so that nothing in there can call me.'], ['Benvinda', 'I am Benvinda. Nobody has gone looking for me. The one who says that he owns me has only sent a man with a rope. Tell me which way he did not go.', 'Over here!'], ['Isidoro', 'Isidoro. Seventy-one years old. I told it that it was lying, and it was so pleased with me that it brought me soup.', 'My legs!'], ['Cosme', 'I am Cosme. I did not cry. That is Damiana over there, she did not cry either.', 'Damiana!', [-6.4, 8.6, 0, 4], 'We play cavern. Damiana is the demon. I say everything that is true, and she says it is not.'], ['Damiana', 'Did you say that my brother is all right? Say it again. You do not lie, do you?', 'Cosme!', [-5, 9.4, -6, 4], 'I am not the demon today. That was a lie, so I am.'], ['Efigênia', 'Efigênia. I counted the days on the wall, and then he told me that it was Sunday every time. Let us go. I can carry the little one.', 'They are here!', [22.6, 6.8, 16, 2], 'I light a candle for you on Sundays. This time it really is Sunday, I have asked three people.']];
  const WAY_OUT = [{who: 'Isidoro', text: 'Listen. The rock is cracking. He held it up with a lie, and now nobody tells it any more.'}, {who: 'Jacira', text: 'There is a way out behind the throne hall. The jungle is full tonight, and they can smell us. Six people who have not eaten for days cannot run. We go in front, slowly.'}, {who: 'Caetano Lima', text: 'I said in and out. I did not say how many we would be coming out.'}];
  const deepStep = () => { const q = hero?.quests.find(q => q.id === 'the_cavern'); return q ? q.goals.findIndex(g => g.done < g.count) : -1; }, escorting = () => here === 'trail' && deepStep() === 6;
  let faces = 0, wave = 0, throne = false, was = -1; // how many stone faces have heard the right answer, when the next creature comes, and whether he is up
  const goalsDeep = () => hero.quests.find(q => q.id === 'the_cavern').goals;
  function gates() { const s = deepStep(); land.gates(s > 0, [0, 1, 2, 3].map(i => s < 0 || (i < 3 ? i < faces : s >= 4 && !(throne && s === 4))), s < 0 || s === 6); }
  /** Everything as far as the story has come: what has been won stays won, and a face that has been answered stays open once its hall has been entered. */
  function prepare() {
    const s = deepStep(); throne = false; wave = 1; was = s; faces = s < 0 || s > 3 ? 3 : max(0, s - 1 + (goalsDeep()[s].done > 0 ? 1 : 0)); gates(); land.settle(); if (s < 0) return land.captives(0, 0); const done = s > 5 ? 6 : s === 5 ? goalsDeep()[5].done : 0; land.captives(6 - done, done);
  }
  function deepArrive() {
    prepare(); const s = deepStep(); if (s >= 5) { const [x, z, yaw] = land.entry.deep; me.x = x; me.z = z; me.yaw = cam.yaw = yaw + PI; cam.x = x + sin(cam.yaw) * 5.8; cam.z = z; }
    if (s !== 1 || goalsDeep()[1].done || deeds.falsum) return; land.gates(false, [], false); land.settle();
    lines.push({who: 'Caetano Lima', text: 'Amaro? Amaro! ... There is a fire. Somebody has been here.'}, {who: 'Jacira', text: 'And look at the footprints. All of them go in.'});
    then = () => { deed('falsum', true); gates(); me.bumped = .5; play('thunder', .8); spark(-9, 3, 0, '#cfc6e0', 40, 4, 1, 5); lines.push({who: 'Jacira', text: 'The gate! It came down behind us, and there is no handle on this side.'}, {who: 'A voice in the rock', text: 'Do not be afraid. This is not a trap. There are no prisoners here, I have no army, and my name is certainly not Falsum.'}, {who: 'The Grimoire', text: 'Falsum. I have read about him. He is a demon lord, and he cannot say one true thing. Now turn around everything you have just heard.'}, {who: 'Caetano Lima', text: 'So it is a trap, with prisoners. And an army.'}, {who: 'The Grimoire', text: 'And a way through. Those stone faces only open for somebody who can think straight. A wrong answer hurts.'}); talk(); };
  }
  const LIES = ['“There is nothing at all behind this door.”', '“The guardians of the forest are here because they want to be.”', '“My wolves have eaten. They are quite full.”'];
  /** A riddle at the door. A wrong answer hurts, and the face thinks of another one. */
  function askFace() {
    const i = faces, q = Logic.door(i); askLock({...q, done() { faces = i + 1; wave = 1.4; gates(); play('parry', .6); toll(.3); me.bumped = .3; note(`${q.yes} Falsum: ${LIES[i]}`, 7); nearby(); }, miss(n) {
      const pain = min(Math.ceil(F(0)) - 1, Math.round(F(1) * .18)); play('thunder', .5); flash(land.faces[i].x - 1, 2.4, 0, 4, land.ROOMS[i + 1].tone, .6); if (pain > 0) blow({x: me.x + 2, z: me.z, h: 0, dead: 1}, pain); note(`${q.no(n)} The face frowns, and thinks of another riddle.`, 7); }});
  }
  const deepSpot = () => { const s = deepStep(); if (s < 1) return null; if (s > 5) return [land.doors[1].x, 0]; if (s === 5) return nearest(land.cages.filter(c => c.held)); const f = nearest(alive()); if (f) return f; if (s === 4) return [land.HALL + 6, 0]; const a = land.acts[s - 1]; return faces < s ? [a.x, 0] : [a.x + 12, 0]; };
  /** His army comes a few at a time, and each hall has its own. */
  function stepDeep(dt) {
    if (here !== 'cavern' || me.down) return; const s = deepStep();
    if (s !== was) { if (was > 0 && was < 4 && s === was + 1) { play('solved', .5); const got = R.findPotion() ? ' One of them has left a potion behind.' : ''; gates(); note(s === 4 ? `The last door opens by itself. He is expecting you.${got}` : `${s === 3 ? 'The green rings burst, and the Curupiras run home, backwards.' : 'It is quiet.'} At the end of the hall, the next face opens its eyes.${got}`, 6); if (s === 4) toll(.4); } was = s; wave = 1; }
    if (s > 0 && s < 4 && faces >= s) {
      const g = goalsDeep()[s], here_ = alive().filter(f => f.d.id === g.target).length, most = min(g.count - g.done, hero.level > 3 ? 3 : 2); if (here_ >= most || (wave -= dt) > 0) return; wave = here_ + 1 < most ? .6 : 2.4;
      const A = land.ROOMS[s], z = range(-6, 6), from = max(me.x, A.x0); let x = clamp(from + range(9, 13), A.x0 + 8, A.x1 - 2); if (hypot(x - me.x, z - me.z) < 7) x = clamp(me.x - range(9, 12), A.x0 + 2, A.x1 - 2); const f = summon(g.target, x, z); if (!f) return; f.hunt = true; f.wait = 1.1; f.yaw = atan2(x - me.x, z - me.z); flash(x, 1, z, 2.4, A.tone, .6); spark(x, 1, z, A.tone, 24, 3, .8, 3); play('dodge', .5);
    } else if (s === 4 && !throne && me.x > land.HALL + 2.6) {
      throne = true; gates(); play('thunder', .7); me.bumped = .4; const first = !warned.throne; warned.throne = 1;
      if (first) lines.push({who: 'Falsum', text: 'You are free to go. The door behind you is wide open, and nobody has ever paid me for these people.'}, {who: 'The Grimoire', text: 'So it is shut, and somebody pays him. Remember how he works: everything he says is false. When he makes a claim, three rings light up. Stand on the one with what must then be true.'}, {who: 'Falsum', text: 'And I am terribly afraid of you.'});
      then = () => { const [x, z] = land.SPRING, f = summon('falsum', x, z); f.hunt = true; f.wait = 2; f.yaw = atan2(x - me.x, z - me.z); target = f; flash(x, 2, z, 6, '#ff8a3a', .8); for (let i = 0; i < 10; i++) spark(x + cos(i * PI / 5) * 2, 1, z + sin(i * PI / 5) * 2, i % 2 ? '#ffb02e' : '#ff5a2a', 10, 5, 1, 3); play('thunder', .9); music('boss'); note(`${f.d.name}. Everything he says is false.`, 4); }; if (first) talk(); else { const go_ = then; then = null; go_(); }
    }
  }
  /** Three rings, three sentences, and whatever he has just said is not so. */
  RIDDLES.falsum = (f, stage) => { const q = Logic.lies(stage, land.RUGS.map(r => r[1])); onRings(f, {...q, list: q.list.map((o, i) => ({ok: o.ok, why: o.why, text: land.RUGS[i][0]}))}, '#ffb48a', s => { flash(s.x, 1, s.z, 4, '#ff6a3a', .7); for (let i = 0; i < 4; i++) spark(s.x + range(-1.4, 1.4), .3, s.z + range(-1.4, 1.4), i % 2 ? '#ffb02e' : '#ff5a2a', 14, 6, 1.1, 5); }); };
  STRIKES.falsum = {say: '“No fire will ever fall on you.” So keep moving!', tone: '#ffb48a', place: i => { const a = range(0, 7), d = i ? range(1, 4) : 0; return [me.x + cos(a) * d, me.z + sin(a) * d]; }, term: () => ' '};
  FALLEN.falsum = f => {
    endQuiz(); clearBlasts(); flash(f.x, 2, f.z, 7, '#ffe9a8', 1); for (let i = 0; i < 12; i++) spark(f.x + cos(i * PI / 6) * 2.4, 1.6, f.z + sin(i * PI / 6) * 2.4, i % 2 ? '#ffb02e' : '#fff6da', 16, 6, 1.6, 3); play('thunder', .8);
    return () => { throne = false; hero = R.hero(); was = deepStep(); gates(); land.captives(6, 0); refresh(); lines.push({who: 'Falsum', text: 'I have won.'}, {who: 'The Grimoire', text: 'And that was the last one.'}, {who: 'Falsum', text: 'No gentleman with clean cuffs has ever paid me by the head. And he will not come back.'}, {who: 'Jacira', text: 'Did you hear that? Turn it around. Somebody buys people here, and he will be back. The locks, quick!'}); talk(); };
  };

  // ================================================================ the places abroad where somebody has to be set free (realms.js, puzzles.js)
  const realmQuest = id => hero?.quests.find(q => q.id === 'r_' + id), FREE = {temples: 'temples_free', great_wall: 'wall_free', monastery: 'monastery_free', england: 'crown_free', black_sun: 'lodge_free', oil_fields: 'fields_free', hollow_hill: 'hill_open', salt_mine: 'salt_free', sphinx_pass: 'road_open', winter_palace: 'spring_back', seven_gates: 'gates_shut'};
  const letIn = id => !!R.flag(FREE[id]) || !!realmQuest(id) && realmQuest(id).goals[0].done > 0, halls = () => { const q = realmQuest(here), i = q.goals.findIndex(g => g.event === 'defeat'); return q.goals.slice(i); };
  /** How far the hero has come here: the halls are 0 to 2, 3 is whoever rules here, 4 the cages, 5 all done; below 0 nobody has asked for help yet. */
  const stage = () => { const q = realmQuest(land.realm); if (!q) return R.flag(FREE[land.realm]) ? 5 : -1; const i = q.goals.findIndex(g => g.event === 'defeat'), n = q.goals.findIndex(g => g.done < g.count); return n < 0 ? 5 : n - i; };
  let lungs = 1, clockLeft = 0, gasp = 0, fume = 0; // air or warmth, what is left on the clock, the next gasp, and the next fume of the dragon
  const twist = kind => land.tale.twist?.kind === kind ? land.tale.twist : null, realmGates = () => { const s = stage(); land.gates([0, 1, 2, 3].map(i => s > 4 || (i < 3 ? i < faces : s >= 3 && !(throne && s === 3)))); };
  /** Whoever asked for help shows the way, and fights at the hero's side once they respect them; until then they wait at the camp and ask. */
  function withGuide(people, party) {
    const [id, name, student] = land.tale.guide, i = people.findIndex(p => p.id === id), a = R.asker(id), p = i >= 0 ? people[i] : null; if (stage() < 0) return;
    if (a.rank > 0) { if (p) { if (stage() > 4) return; people.splice(i, 1); } if (stage() > 4) return people.push({id, name, greeting: a.again, bless: -1}); party.unshift({id, name, student, guide: true}); party.length = min(3, party.length); }
    else if (!p) people.push({id, name, greeting: a.again, bless: -1});
  }
  function prepareRealm() {
    const s = stage(), g = s >= 0 && s < 5 ? halls()[s] : null; throne = false; wave = 1; was = s; faces = s > 2 ? 3 : max(0, s + (g?.done > 0 ? 1 : 0)); lungs = 1; clockLeft = twist('clock')?.secs || twist('sand')?.secs || 0; fume = 3; gasp = 0; land.pour(1); realmGates(); land.settle(); perch();
    if (s > 4 || s < 0) return land.captives(s < 0 ? 5 : 0, 0); const done = s === 4 ? g.done : 0; land.captives(5 - done, done);
  }
  /** The dragon flies over the gate he guards, and over the hall while he is angry. */
  function perch() { const s = stage(); land.air.on = !!twist('dragon') && s >= 0 && s < 3; land.air.perch = [5, 28, 54][max(0, min(2, s))] + (faces > s ? 20 : 0); }
  function realmArrive() {
    prepareRealm(); const s = stage(); if (s > 3) { const [x, z, yaw] = land.entry.deep; if (s === 4) { me.x = x; me.z = z; me.yaw = cam.yaw = yaw + PI; cam.x = x + sin(cam.yaw) * 5.8; cam.z = z; } }
    if (s >= 0 && here !== 'england' && !deeds['in.' + here]) { deed('in.' + here, true); const w = needsRespect(); lines.push(...land.tale.enter, ...(w ? [w] : [])); }
  }
  const needsRespect = () => { const [id, name] = land.tale.guide; return R.asker(id).rank > 0 ? null : {who: name, text: 'I know the way, but I want to know whom I am walking with. Answer what I ask, here at the camp, and I will fight at your side. Or go in alone. The gate will not mind.'}; };
  const words_ = kind => ({...land.tale.words[kind]});
  /** A question at one of the three gates. A wrong answer hurts, and there is another question. */
  function askGate() {
    const i = faces, [who, kind] = land.tale.gates[i], q = Puzzles.make(kind, words_(kind)), D = twist('dragon'); if (D) { land.air.dip = 2; play('thunder', .3); }
    askLock({...q, who, done() {
      faces = i + 1; wave = D ? 1.8 : 1.4; realmGates(); perch(); play('parry', .6); toll(.3); me.bumped = .3; note(`${q.yes} ${land.tale.after[i]}`, 7); const c = twist('clock'); if (c) { clockLeft = min(c.secs, clockLeft + c.more); flash(land.faces[i].x, 8, -12, 9, '#ffb04a', 1); } if (twist('sand')) { clockLeft = twist('sand').secs; } if (D) { fume = 8; dragonFire(5); } nearby(); },
    miss(n) { const pain = min(Math.ceil(F(0)) - 1, Math.round(F(1) * .18)); play('thunder', .5); flash(land.faces[i].x - 1, 2.4, 0, 4, land.tones[i + 1], .6); if (pain > 0) blow({x: me.x + 2, z: me.z, h: 0, dead: 1}, pain); note(`${q.no(n)} It hurts, and here is another one.`, 7); }});
  }
  /** Fire out of the sky, in rings that one can step out of. */
  function dragonFire(n) {
    land.air.dip = 2; play('thunder', .6); const damage = max(4, Math.round(F(1) * .11)); for (let i = 0; i < n; i++) { const a = range(0, 7), d = i ? range(1.5, 6) : 0, o = {x: me.x + cos(a) * d, z: me.z + sin(a) * d}; keepIn(o, .4); mark({x: land.air.perch, y: 6, z: 0, h: 0, d: {id: 'black_dragon'}}, o.x, o.z, 1.2 + i * .3, damage, ' '); blasts[blasts.length - 1].ring.material.color.set('#ff7a3a'); }
  }
  const realmSpot = () => { const s = stage(); if (s < 0 || s > 4) return null; if (s === 4) return nearest(land.cages.filter(c => c.held)); const f = nearest(alive()); if (f) return f; if (s === 3) return [land.HALL + 6, 0]; const a = land.acts.filter(a => a.run === 'mask')[s]; return faces <= s ? [a.x, 0] : [a.x + 12, 0]; };
  /** Somebody of the army of this place appears near the hero, and not on top of them. */
  function rally(id, s) {
    const A = land.ROOMS[s + 1], z = range(-6, 6), from = max(me.x, A.x0); let x = clamp(from + range(9, 13), A.x0 + 8, A.x1 - 2); if (hypot(x - me.x, z - me.z) < 7) x = clamp(me.x - range(9, 12), A.x0 + 2, A.x1 - 2);
    const f = summon(id, x, z); if (!f) return null; f.hunt = true; f.wait = 1.1; f.yaw = atan2(x - me.x, z - me.z); flash(x, 1, z, 2.4, land.tones[s + 1], .6); spark(x, 1, z, land.tones[s + 1], 24, 3, .8, 3); play('dodge', .5); return f;
  }
  const letGo = f => { spark(f.x, f.y + 1, f.z, '#ffe08a', 26, 4, .9, 2); R.remove(f.h); vanish(f); f.dead = true; };
  function stepRealm(dt) {
    if (!land.realm || me.down) return gauge.show(''); const s = stage(), A = land.tale, room = Realms.roomOf(me.x);
    if (s !== was) {
      const won = was >= 0 && was < 3 && s === was + 1; if (won) { play('solved', .5); const got = R.findPotion() ? ' One of them has left a potion behind.' : ''; realmGates(); perch(); note(A.cleared[was] + got, 6); if (s === 3) toll(.4); if (twist('sand')) { clockLeft = twist('sand').secs; land.pour(1); for (const f of alive()) letGo(f); } if (twist('pack')) for (const f of alive()) letGo(f); }
      if (was < 0 && s === 0) { prepareRealm(); gather(); } was = s; wave = 1;
    }
    if (here === 'england') {
      if (s >= 0 && s < 5 && me.x > 6 && !deeds['in.england']) { deed('in.england', true); const w = needsRespect(); lines.push(...A.enter, ...(w ? [w] : [])); return talk(); }
      const under = me.x > 12; if (land.under === undefined) land.under = under; if (under !== land.under && state === 'play') { land.under = under; const x = under ? 15.4 : 8.4; for (const f of alive()) letGo(f); return fade(() => { me.x = x; me.z = 0; cam.x = x + sin(cam.yaw) * 5.8; cam.z = cos(cam.yaw) * 5.8; for (const m of mates) { m.x = x; m.z = m.i ? 1.4 : -1.4; } play('dodge', .5); if (under) note('The bell sinks. Green, then blue, then a garden gate.', 4); }, 500); }
    }
    // air and warmth
    const B = twist('breath'), cold = B && room > 0 && s < 5; if (B) {
      const by = land.rests.some(([x, z]) => hypot(x - me.x, z - me.z) < 2.6); if (!cold || by) lungs = min(1, lungs + dt / (by ? 1.6 : .8)); else lungs = max(0, lungs - dt / B.secs);
      if (by && lungs < 1 && Math.random() < dt * 8) spark(me.x, me.y + 1, me.z, here === 'england' ? '#e8fff8' : '#ffb04a', 3, 1.4, .7, -2); if (lungs > .5) faint = false; else if (lungs < .3 && !faint) { faint = true; note(B.low, 3.5); play('fizzle', .3); }
      gasp -= dt; if (lungs <= 0 && gasp <= 0) { gasp = 2.4; const pain = min(Math.ceil(F(0)), Math.round(F(1) * .08)); note(B.low, 2.5); blow({x: me.x + 1, z: me.z, h: 0, dead: 1}, max(1, pain)); }
      gauge.show(cold ? `${B.name}: ${lungs < .3 ? 'go to' : 'more at'} ${B.spots}` : '', lungs);
    }
    const C = twist('clock'); if (C) { const on = s >= 0 && s < 3 && faces > 0; if (on) { clockLeft -= dt; gauge.show(`${C.name}: ${clockSay(max(0, clockLeft))}`, clockLeft / C.secs); if (clockLeft <= 0) { clockLeft = C.secs; return fade(() => { clearFoes(); stand('safe'); prepareRealm(); gather(); refresh(); note(C.out, 6); }, 700); } } else gauge.show(''); }
    const S = twist('sand'); if (S) { const on = s >= 0 && s < 3 && faces > s; if (on) { clockLeft -= dt; if (clockLeft <= 0) { clockLeft = S.secs; if (alive().length < 5) rally(S.foe, s); note(S.out, 4); play('thunder', .4); } land.pour(clockLeft / S.secs); gauge.show(`${S.name}: ${Math.ceil(clockLeft)} s`, clockLeft / S.secs); } else gauge.show(''); }
    if (!B && !C && !S) gauge.show('');
    if (s >= 0 && s < 3 && faces > s) {
      const g = halls()[s], here_ = alive().filter(f => f.d.id === g.target).length, pack = twist('pack'), most = min(g.count - g.done, 3); if (twist('dragon') && (fume -= dt) <= 0) { fume = range(8, 11); dragonFire(4); }
      if (pack && here_) { const all = alive().length - here_; if (all < min(3, 1 + s) && (f_ -= dt) <= 0) { f_ = 4.5; const b = pack.beasts.slice(0, 2 + s); rally(pick(b), s); } }
      if (pack && !here_ && was_ > 0) { const free = alive(); for (const f of free) letGo(f); if (free.length && g.done < g.count) note('The chains fall off, and the beasts run for the hills.', 4); } was_ = here_;
      if (here_ >= most || (wave -= dt) > 0) return; wave = here_ + 1 < most ? .6 : 2.4; const f = rally(g.target, s); if (f && pack) { was_ = here_ + 1; if (!warned.wage) { warned.wage = 1; note('He holds the chains! Beat the wizard, and his beasts run free.', 5); } }
    } else if (s === 3 && !throne && me.x > land.HALL + 2.6) {
      throne = true; realmGates(); play('thunder', .7); me.bumped = .4; const first = !warned['met' + here]; warned['met' + here] = 1; if (first) lines.push(...A.meet);
      then = () => { const [x, z] = land.SPRING, f = summon(A.boss, x, z); land.air.on = false; f.hunt = true; f.wait = 2; f.yaw = atan2(x - me.x, z - me.z); target = f; flash(x, 2, z, 6, A.strike[1], .8); for (let i = 0; i < 10; i++) spark(x + cos(i * PI / 5) * 2, 1, z + sin(i * PI / 5) * 2, i % 2 ? '#ffffff' : A.strike[1], 10, 5, 1, 3); play('thunder', .9); music('boss'); note(`${f.d.name}. Stand on the ring that is right.`, 4); }; if (first) talk(); else { const go_ = then; then = null; go_(); }
    }
  }
  let f_ = 2, was_ = 0, faint = false;
  function realmWon() { hero = R.hero(); realmGates(); music(land.music); play('levelup', .5); gather(); refresh(); findGoal(); note(land.realm === 'england' ? 'Everybody is safe. The bell takes you up whenever you like.' : 'Everybody is safe, and the way back is open.', 5); save(); }
  for (const id of Realms.IDS) {
    const A = Realms.TALES[id], tone = A.strike[1];
    RIDDLES[A.boss] = (f, n) => { const kind = A.asks[n], q = Puzzles.ask(kind, {...A.words[kind]}, land.RUGS, A.title, A.says[n]); onRings(f, q, tone, s => { flash(s.x, 1, s.z, 4, tone, .7); for (let i = 0; i < 4; i++) spark(s.x + range(-1.4, 1.4), .3, s.z + range(-1.4, 1.4), i % 2 ? '#ffffff' : tone, 14, 6, 1.1, 5); }); };
    STRIKES[A.boss] = {say: A.strike[0], tone, place: i => { const a = range(0, 7), d = i ? range(1, 4) : 0; return [me.x + cos(a) * d, me.z + sin(a) * d]; }, term: () => ' '};
    FALLEN[A.boss] = f => { endQuiz(); clearBlasts(); flash(f.x, 2, f.z, 7, '#ffe9a8', 1); for (let i = 0; i < 12; i++) spark(f.x + cos(i * PI / 6) * 2.4, 1.6, f.z + sin(i * PI / 6) * 2.4, i % 2 ? tone : '#fff6da', 16, 6, 1.6, 3); play('thunder', .8); return () => { throne = false; hero = R.hero(); was = stage(); realmGates(); land.captives(5, 0); refresh(); music(land.music); lines.push(...A.fall); talk(); }; };
  }

  // ---------------------------------------------------------------- six people on foot, and a jungle that can smell them
  let flock = [], crumbs = [], camp = 0, sprung = false, losing = false;
  const CAMPS = [36, 10, -14], AMBUSH = [25, -2, -30], campAt = i => i ? [CAMPS[i], Art.pathZ(CAMPS[i])] : [Art.HOLE.x, Art.HOLE.z - 4.2];
  function clearFlock() { for (const v of flock) { scene.remove(v.body.root); v.mark.remove(); } flock = []; crumbs = []; losing = false; }
  /** Everybody at the last fire, rested. From the cavern the way begins at its mouth. */
  function muster(fresh) {
    clearFlock(); camp = fresh ? 0 : deeds.camp || 0; deed('camp', camp); sprung = false; const [x, z] = campAt(camp), yaw = camp ? PI / 2 : 0;
    Object.assign(me, {x, z, yaw, up: 0, vy: 0, roll: 0}); me.y = ground(x, z); cam.yaw = yaw; cam.pitch = .2; cam.x = x + sin(yaw) * 5.8; cam.z = z + cos(yaw) * 5.8; cam.y = me.y + 3; if (camp) lightFire(x + 1.4, z + 1.8);
    flock = KIN.map(([name], i) => { const body = School.person('captive' + LOOK_[i]), a = i / 6 * PI + (camp ? -PI / 2 : 0) , o = {x: x + cos(a) * 2.6 + (camp ? 1 : 0), z: z + sin(a) * 2.4}; keepIn(o, .3); scene.add(body.root); const mark = el('div', {className: 'm kin'}, el('em'), el('div', {className: 'bar'}, el('i')), el('span', {textContent: name})); mark.hidden = true; $('marks').append(mark); return {i, name, body, mark, x: o.x, z: o.z, yaw, hp: 100, speed: 0, ow: 0}; });
    if (fresh) note('Six people behind you, and the whole trail in front of you. Do not run ahead: whatever hunts here will go for them.', 7);
  }
  function regroup(text) { R.rest(1, here); R.calm(); clearFoes(); dismiss(); aim = false; muster(); gather(); populate(); refresh(); save(); $('dark').style.opacity = 0; note(text, 6); }
  /** What a creature on the trail goes for: whoever is nearest, and the hero a little sooner. */
  function quarry(f, dt) {
    const kin = doubles.length ? [...flock, ...doubles] : flock; if (!kin.length || f.d.boss || f.pupil && !doubles.length) return f.prey = me; f.pick = (f.pick ?? 0) - dt; if (f.prey && f.pick > 0 && !(hidden && f.prey === me) && (f.prey === me || kin.includes(f.prey))) return f.prey;
    f.pick = 2.6; let best = me, near = hidden ? 1e9 : hypot(me.x - f.x, me.z - f.z) * (doubles.length ? 1.4 : .75); for (const v of kin) { const d = hypot(v.x - f.x, v.z - f.z); if (d < near) { near = d; best = v; } } return f.prey = best;
  }
  function hurt(v, damage) {
    if (v.double) { v.hp--; v.ow = .3; play('hit', .3); spark(v.x, ground(v.x, v.z) + 1.2, v.z, '#cfd8ff', 14, 3, .4, 3); if (v.hp <= 0) puff(v); return; }
    if (losing || !flock.includes(v)) return; v.hp -= damage; v.ow = .4; const y = ground(v.x, v.z) + 1.6; play('hit', .5); floater(v.x, y + .5, v.z, KIN[v.i][2], '#ffb0a0', 1); spark(v.x, y, v.z, '#ff5a4a', 10, 3, .4, 4); if (!warned.kin) { warned.kin = 1; note('They are going for the villagers! Get between them, or strike first.', 4); }
    if (v.hp > 0) return; losing = true; note(`${v.name} is down!`, 3); fade(() => regroup(`Your friends have carried everybody back to the last fire. ${v.name} can stand again. Nobody is left behind.`), 900);
  }
  function stepFlock(dt) {
    if (!flock.length) return; const hunted = alive().some(f => f.hunt), last_ = crumbs[crumbs.length - 1]; if (!last_ || hypot(last_[0] - me.x, last_[1] - me.z) > .7) { crumbs.push([me.x, me.z]); if (crumbs.length > 90) crumbs.shift(); }
    for (const v of flock) {
      const at = crumbs[crumbs.length - 2 - v.i * 2] || null, away = hypot(me.x - v.x, me.z - v.z); v.speed = 0; v.ow = max(0, v.ow - dt); if (!hunted) v.hp = min(100, v.hp + dt * 5);
      if (at) { const k = v.i % 2 ? .55 : -.55, dx = at[0] - v.x, dz = at[1] + k - v.z, d = hypot(dx, dz); if (d > .8 && away > 2) { v.speed = min(away > 13 ? 7.4 : 5.7, d * 2.6); v.x += dx / d * v.speed * dt; v.z += dz / d * v.speed * dt; v.yaw += turn(v.yaw, atan2(-dx, -dz)) * min(1, dt * 8); } }
      for (const o of flock) if (o !== v) { const dx = v.x - o.x, dz = v.z - o.z, l = hypot(dx, dz); if (l < .75 && l > .001) { v.x += dx / l * (.75 - l) * .5; v.z += dz / l * (.75 - l) * .5; } } keepIn(v, .28);
      const y = ground(v.x, v.z), b = v.body.root; b.position.set(v.x, y, v.z); b.rotation.set(v.ow > 0 ? .3 : 0, v.yaw, v.speed ? sin(clock * 9 + v.i) * .05 : 0); v.body.walk ? v.body.walk(dt, clock + v.i, v.speed) : v.body.update(dt, clock + v.i, 0, 0);
      const p = v.hp < 99 && state === 'play' && onScreen(v.x, y + 2.1 * b.scale.y, v.z); if (v.mark.hidden !== !p) v.mark.hidden = !p; if (p) { v.mark.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] - 46).toFixed(1)}px)`; v.mark.children[1].firstChild.style.transform = `scaleX(${max(0, v.hp / 100)})`; }
    }
    if (losing) return;
    if (!sprung && me.x < AMBUSH[camp]) {
      sprung = true; const more = hero.level > 4 ? [pick(R.roaming('trail'))] : [], who = [[...more, 'chupacabra', 'chupacabra'], [...more, 'lobisomem', 'chupacabra'], [...more, 'lobisomem', 'lobisomem', ...(hero.level > 3 ? ['chupacabra'] : [])]][camp];
      who.forEach((id, i) => { const back = i % 2 ? 7 : -11, x = clamp(me.x + back, -52, 52), f = summon(id, x, Art.pathZ(x) + (i % 2 ? 11 : -11)); if (!f) return; f.hunt = true; f.wait = 1.2; flash(f.x, f.y + 1, f.z, 1.8, '#ffb0a0', .5); }); play('thunder', .35); note(pick(['Eyes between the trees, on both sides!', 'The jungle holds its breath. Then it comes.', 'Something hops across the path in front of you, and something else behind you.']), 3.5);
    } else if (sprung && camp < 2 && !hunted && me.x < CAMPS[camp + 1] + 3) {
      camp++; sprung = false; deed('camp', camp); const [x, z] = campAt(camp); lightFire(x + 1.4, z + 1.8); for (const v of flock) v.hp = 100; const got = R.findPotion(); refresh(); save(); play('solved', .5); note(`Jacira lights a small fire, and everybody gets their breath back.${got ? ' Efigênia has found a potion in her apron.' : ''} From here on, this is where you begin again.`, 5);
    }
  }

  /** A lock that wants a number. */
  function askLock(k) {
    release(); state = 'lock'; play('page', .4); $('gatelock').hidden = false; $('locksay').textContent = k.text; $('lockhint').textContent = k.hint; $('locktitle').textContent = k.who; $('lockfigure').innerHTML = k.figure || ''; $('lockfigure').hidden = !k.figure;
    $('lockopts').classList.toggle('words', !!k.words); $('lockopts').replaceChildren(...k.options.map(n => { const b = el('button', {className: 'do', textContent: n}); b.onclick = () => {
      if (k.done) { closeLock(); return n === k.key ? k.done() : k.miss(n); }
      if (n === k.key) { deed('lock.' + here, true); closeLock(); play('parry', .6); toll(.3); note(k.yes, 6); flash(me.x + sin(me.yaw) * -1.6, me.y + 1.4, me.z + cos(me.yaw) * -1.6, 1.8, '#ffd98a', .6); return setTimeout(() => { if (state === 'play' && !below() && abroad()?.lock === k) down(); }, 2600); }
      play('fizzle', .5); b.disabled = true; $('lockhint').textContent = `${k.wrong || 'The wheels spring back.'} ${k.no(n)}`; }; return b; }), el('button', {className: 'do soft', textContent: 'Leave it', onclick: closeLock}));
  }
  function closeLock() { $('gatelock').hidden = true; if (state === 'lock') state = 'play'; nearby(); }

  /** The lock gates open, and what slept under them gets up. */
  function wakeDragon() {
    const beast = beastOf(); if (lacks(...beast.needs)) return; release(); for (const f of foes) if (!f.dead) { R.remove(f.h); vanish(f); } foes = []; target = null; respawn = 0; land.storm(true); play('thunder', .8); me.bumped = .5; place = null; $('prompt').hidden = true;
    const [x, z] = land.SPRING, f = summon(beast.id, x, z); f.hunt = true; f.wait = 2.4; if (beast.id === 'yinglong') { f.under = {t: 5.2, from: 16, fall: 1.7, x, z}; f.sink = -16; f.climbs = 0; } else { f.rise = 1; f.sink = ['dragon_harz', 'zmey_gorynych', 'storm_dragon'].includes(beast.id) ? -15 : beast.id === 'hessian' ? 0 : 6; } f.yaw = atan2(x - me.x, z - me.z); me.yaw = cam.yaw = atan2(me.x - x, me.z - z); cam.pitch = .12; music('boss'); note(`${f.d.name}. ${f.d.lore.split('. ')[0].replace(/\.$/, '')}.`, 4); nearby();
  }

  function nearby() {
    let p = null; const near = (x, z, d) => hypot(me.x - x, me.z - z) < d, hunted = alive().some(f => f.hunt);
    if (state === 'ride') return; if (calling || (steed?.fly || wings) && me.up > 1.5) { place = null; $('prompt').hidden = true; return; }
    if (lesson) { if (!lesson.on) p = {say: 'I am ready', ready: true}; }
    else if (trying()) p = land.doors.some(d => near(d.x, d.z, d.r)) ? {to: 'trail', say: 'Back to the trail'} : {solve: true, say: 'Solve before the tribunal'};
    else if (hunted && land.fires?.some(f => f.lit && near(f.x, f.z, f.r + 1.9))) { const a = land.acts.filter(a => land.fires[a.i].lit).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0]; p = {act: 'douse', a, say: a.say}; }
    else if (hunted && below() && near(land.entry.down[0] - 4.6, 0, 3)) p = {act: 'up', say: land.flee || 'Run back up the stairs'};
    else if (!hunted) {
      const far = o => hypot(o.x - me.x, o.z - me.z), act = land.acts?.filter(a => near(a.x, a.z, a.r) && ACT[a.run](a)).sort((a, b) => far(a) - far(b))[0]; let f = folk.filter(f => near(f.x, f.z, 2.9)).sort((a, b) => far(a) - far(b))[0]; if (f && act && (!f.wanted || act.run === 'haunt') && !f.duel && far(act) < far(f)) f = null; // somebody who stands beside a thing does not hide it
      if (f && f.id === 'lucas' && asked && trial()) p = {appear: true, say: 'Appear before the tribunal'};
      else if (f?.chess) p = {chess: f, say: games(f.id).now ? `Go on with your game against ${f.short}` : `Play chess with ${f.short}`};
      else if (f?.duel) p = {duel: true, say: `Challenge ${abroad().title}`};
      else if (f) p = {who: f, say: !f.wanted && f.bless >= 0 ? (f.bless ? `${f.short}: give ${f.bless} g of dust for a blessing` : `${f.short}: receive a blessing`) : `Talk to ${f.short}`};
      else if ((here !== 'cavern' || deepStep() === 5) && (!land.realm || stage() === 4) && land.cages?.some(c => c.held && near(c.x, c.z + 1, 2.8))) p = {cage: land.cages.find(c => c.held && near(c.x, c.z + 1, 2.8)), say: 'Break the lock'};
      else if (land.bed && near(land.bed.x, land.bed.z, land.bed.r) && !(act?.run === 'haunt' && far(act) < far(land.bed))) p = {bed: true, say: land.bed.say || 'Sleep at the inn'};
      else if (act) p = {act: act.run, a: act, say: act.now?.(R.flag) || act.say};
      else { const d = land.doors.find(d => near(d.x, d.z, d.r) && !d.off && (!d.flag || R.flag(d.flag))), l = land.looks?.find(l => near(l.x, l.z, l.r)); p = d ? {to: d.to, say: d.now?.() || d.say, shut: d.shut, by: d.by} : l ? {look: l, say: l.say} : null; const w = !p && dens.find(d => near(d.x, d.z, d.body.radius + 3.1)); if (w) p = {bind: w, say: hero.level < w.m.level ? `Look at the ${w.m.name}` : w.m.done ? `Go on with the ${w.m.name}: ${w.m.done} of ${w.m.proofs}` : `Bind the ${w.m.name}`}; }
    }
    place = p; if ($('prompt').hidden !== !p) $('prompt').hidden = !p; if (p) words($('prompt'), p.say);
  }
  function use() {
    if (state === 'ride') { ride.t = ride.all; ride.say = []; return stepRide(0); }
    if (!canAct()) return; nearby(); const p = place; if (!p) return; if (p.bind) return approach(p.bind); if (steed && !p.who && !p.to && !p.look && !p.chess) climbDown(true);
    if (p.solve) return openBook(); if (p.appear) return sitDown(); if (p.act) return {haunt: () => askSpirit(p.a.i), mask: land.realm ? askGate : askFace, contest: contestDesk, ring, sail, row, chart: openChart, down: abroad() ? down : descend, up, face, wake: wakeDragon, douse: () => faceFire(p.a)}[p.act](); if (p.duel) return challenge();
    if (p.ready) return startFight(); if (p.chess) return sitAtBoard(p.chess);
    if (p.who) return meet(p.who);
    if (p.look) { play('page', .3); lines.push(...(p.look.now?.(R.flag) || p.look.text).map(text => ({who: p.look.who, text}))); return talk(); }
    if (p.to && trying()) return note('Damião has locked the gate and looks at his boots. Not before the board has decided.', 4);
    if (p.to && flock.length) { if (p.to !== 'town') return note(p.to === 'cavern' ? 'Nobody wants to go back in there.' : 'First bring these people home. The town is at the other end of the trail.', 4); const n = flock.filter(v => hypot(v.x - me.x, v.z - me.z) < 15).length; if (n < flock.length) return note(`Wait for the others. ${n} of ${flock.length} are here.`, 3); }
    if (p.to === 'school' && R.flag('exile')) return note('They are watching the school gate. You cannot go back, not yet.', 4);
    if (p.to === 'village' && R.flag('exile')) return note('Pipa is sitting on the gate, and shakes a finger: the men with the lanterns are asking for you down there as well. Not now.', 5);
    if (Realms.TALES[p.to] && !letIn(p.to)) { const A = Realms.TALES[p.to], q = realmQuest(p.to); return note(q ? `First talk to ${A.guide[1]}. Nobody goes in there without knowing what is inside.` : `${A.guide[1]} looks at you, and shakes their head. This is not for wizards below level ${Abroad[A.hub]?.level || 5}.`, 4); }
    if (p.to) { if (R.open(p.to)) return go(p.to, p.by); return note(p.to === 'school' && !hero.known.length ? 'The gate is shut. First solve an exercise, and defeat a creature of the jungle.' : p.shut, 4); }
    if (p.cage) return unlock(p.cage);
    if (alive().some(f => f.hunt)) return note('Not while you are being hunted.');
    R.rest(1, here); newSparks(); for (const k in deeds) if (k.startsWith('day.')) delete deeds[k]; save(); if (land.fires) { lightFires(); populate(); } $('dark').style.opacity = 1; setTimeout(() => { $('dark').style.opacity = 0; }, 900); note('You sleep. Health and mana are restored, the day is written down, and somebody has put breakfast into your bag.' + (embers() ? ' In the night the wind came from the hill: there are small fires again.' : ''), embers() ? 6 : undefined);
  }
  // What the people in the cellar say when the lock breaks. Their names come first: the delivery book has no column for them.
  const FREED = [['Joaquim', 'My name is Joaquim. If you write any of this down, write that. In their book I am an age and a price.'], ['Bento', 'Bento. I mend nets, in the house by the river lane. Tell Father Inácio he can take one cross down.'], ['Rosa', 'I am Rosa. I walked out of one plantation on my own feet, and I will walk out of here on them too.'], ['Teresa', 'Teresa. There were more of us on Sunday. Remember that there were more.']];
  const FREED2 = [['Firmina', 'Firmina. They put us in here on the night the lady’s people burned the carts. We heard you all singing.'], ['Zacarias', 'Zacarias. I cut stone for this castle, and then they locked me into it. The third bar on the left is badly set. I set it.'], ['Chico', 'I am Chico. Is my horse all right? Miss Zefa said it would wait.']];
  function unlock(c) {
    release(); const deep = here === 'cavern', [who, text] = land.realm ? land.tale.kin[c.i].slice(1) : (deep ? KIN : R.flag('returned') ? FREED2 : FREED)[c.i]; flash(c.x, me.y + 1.6, c.z, 1.8, '#ffd98a', .5); play('parry', .6); land.free(c.i); lines.push({who, text});
    R.notify('free', deep || land.realm ? 'captive' : 'villager'); const said = R.lines(); if (land.realm) { hero = R.hero(); lines.push(...said); if (stage() > 4) then = realmWon; } else if (deep) { hero = R.hero(); lines.push(...said); if (deepStep() === 6) { lines.push(...WAY_OUT); then = () => { gates(); me.bumped = .4; play('thunder', .6); note('The stones at the far end fall apart. There is daylight behind them.', 5); }; } } else lines.push(...(said.length ? said : [{who: '', text: "Free. Luzia's people are waiting at the edge of the trees."}])); refresh(); save(); talk();
  }
  function meet(p) {
    release();
    if (p.id === 'lucas' && trial() && !asked) {
      asked = true; lines.push({who: 'Headmaster Lucas', text: 'The board has called a tribunal, out here, in front of everyone. I asked them for a month. They gave me the afternoon.'}, {who: 'Headmaster Lucas', text: 'I must be honest with you. If it goes badly, the gate will be shut to you for a long time: no classes, no library, nobody here to talk to. Finish what you still want to finish. When you are ready, tell me, and I will call them.'}); play('page', .3); nearby(); return talk();
    }
    if (p.hall && !p.wanted) { if (greeted[p.id]) return question(p); greeted[p.id] = 1; lines.push({who: p.short, text: p.greeting}); then = () => question(p); play('page', .3); return talk(); }
    const b = !p.wanted && p.bless >= 0 ? R.bless(p.id) : {};
    if (b.blessed) {
      flash(me.x, me.y + 1, me.z, 2.6, '#ffd98a', .9); play('solved', .5);
      lines.push({who: p.short, text: 'A grain on the flame. Be still a moment... They heard. The next blow that should end you will not.'}); if (b.foe) lines.push({who: p.short, text: `And they showed me something in the smoke: ${b.foe}. It fears ${b.weak.join(' and ')}.`});
      gather(); refresh(); save(); return talk();
    }
    { const r = Realms.IDS.find(r => Realms.TALES[r].guide[0] === p.id); if (r && realmQuest(r)) follow = 'r_' + r; }
    { const s = hero.quests.find(q => q.id.startsWith('spirits_') && !q.goals[0].done && q.goals[0].target === p.id); if (s) follow = s.id; }
    const over = R.flag('the_end'), party = R.party().length, all = R.people(here).length, gone = () => R.people(here).length !== all;
    if (here !== 'cave') R.notify('talk', p.id); const said = R.lines(), news = said.some(l => l.who), asks = !news && !p.wanted && p.ask.id; if (news) lines.push(...said); else if (asks && greeted[p.id] && !said.length) { refresh(); return question(p); } else lines.push({who: p.short, text: p.greeting}, ...said); if (asks) { greeted[p.id] = 1; then = () => question(p); }
    refresh(); if (gone() || R.party().length !== party) gather(); play('page', .3); save(); if (!over && R.flag('the_end')) then = theEnd; talk();
  }

  /** The last page. The game goes on behind it. */
  function theEnd() {
    release(); state = 'end'; play('levelup', .5); toll(.3); $('end').hidden = false; $('end').scrollTop = 0; $('endsay').textContent = `${hero.name ? hero.name + ', ' : ''}${hero.title}, level ${hero.level}`; $('endcount').replaceChildren(...[[hero.solved, 'exercises solved'], [hero.known.length, 'spells learned'], [Object.values(Abroad).filter(a => a.engine && R.flag(a.free)).length + 1, 'machines broken']].map(([n, t]) => el('li', {}, el('b', {textContent: n}), t))); $('endgo').focus({preventScroll: true});
  }
  $('endgo').onclick = () => { $('end').hidden = true; if (state === 'end') state = 'play'; play('page', .4); refresh(); };

  // ================================================================ classes: a professor announces a creature, gives time to prepare, and calls it
  let lesson = null;
  const PREPARE = 120;
  const PRAISE = {dray: ['Not one hit. I shall put it in my report. Under my own name, naturally.', 'You were hit, but you went on. The assistants never do that. They go down, and then one needs new ones.'], orlov: ['Not one hit. That tells me nothing about the next time. But it was pretty.', 'You were hit, and then you went on as if you had not been. That is the right way. Only the present counts.'], vrettos: ['Perfect. Not one side too many. I would have it cast in bronze, if the bronze were not needed elsewhere.', 'You stepped out of the circle twice. Archimedes would have forgiven you. I have noted it.'], ruy_falcao: ['Not one hit! I had money on you. I had money on the other side as well, of course.', 'You won, and only just. Those are the best evenings. Double or quits?'], thorne: ['A perfect result. I would never believe it, if I had not been standing here.', 'Within the expected range. I had expected rather less.'], von_stahl: ['One. That is the best mark, and I have not given it since 1861. Sit down before I regret it.', 'Two, with a note in the margin. The note says: hurry less.'], delorme: ['Correct. I shall measure it again tonight, and it will be correct again. How dull. How splendid.', 'Off by the width of a hair. It was a thick hair. Well done.'], kuroda_genzo: ['Clean. I shall have it painted, and then I shall have it taken down.', 'One line too many, and still it closes. Beautiful. Do not tell anybody that I said so.'], joao_da_silva: ['Exquisite. May I write down how you did that? For my notes.', 'You survived, which is more than the last idea did.'], helena_duarte: ['Not a scratch. I looked for a mistake and did not find one.', 'Adequate. You were hit, so there is still something to prove.'], baltasar_couto: ['No losses. I shall have to enter that in a separate column.', 'Entered: present, bruised, passed.'], ines_vidal: ['Clean as a drawn circle. Well done.', 'A little crooked, but the figure closes. Well done.'], otavio_reis: ['Not one hit? I would have bet against it, and I have given up betting.', 'You took some hits. On average, so does everybody.'], gu_yanshi: ['No marks lost. I shall have to look at the question again.', 'A pass. The margin is full of blood, but it is a pass.'], harrowgate: ['Remarkable. How did you do that? Slowly, please. I am writing.', 'Bruised, but publishable. I may use this one.'], rosa_amaral: ['I counted the ways that could have gone wrong. You avoided all of them.', 'I counted the ways that could have gone wrong. You tried only a few.']};
  const firstName = p => p.short.replace(/^Captain /, '').split(' ')[0];
  function circle(o, r) { const h = lesson?.hall || bout; if (!h) return; const dx = o.x - h.x, dz = o.z - h.z, l = hypot(dx, dz), most = School.ARENA - r; if (l > most) { o.x = h.x + dx / l * most; o.z = h.z + dz / l * most; } }
  function startClass(p) {
    const foe = R.lesson(p.id, Math.floor(Math.random() * 1e9)); if (!foe.id) return;
    lesson = {prof: p, foe, hall: land.hallOf[p.field], left: PREPARE, on: false, size: 1, alive: 0, hurt: 0, raise: 0}; play('page', .4);
    lines.push({who: p.short, text: `Today: ${foe.name}. ${foe.lore}`}, {who: p.short, text: `You have two minutes. ${R.knows(foe.id) ? 'You have met it before, so you know what it fears.' : 'Solve an exercise and you will see what it fears.'} ${foe.shield ? `It has a shield, and only a ${foe.shield} spell breaks it. ` : ''}Tell me if you are ready sooner.`});
    R.facing(foe.id, 0); talk(); refresh();
  }
  function startFight() {
    if (!lesson || lesson.on) return;
    if (state === 'book') closeBook();
    const l = lesson, h = l.hall, c = Art.SCHOOL[l.prof.field]; l.on = true; l.raise = 2.2; l.size = l.alive = R.lessonSize(l.foe.id); h.light(true);
    if (hypot(me.x - h.x, me.z - h.z) > School.ARENA - 1.5) { flash(me.x, me.y + 1, me.z, 1.4, c); me.x = h.x - cos(h.a) * 7; me.z = h.z - sin(h.a) * 7; flash(me.x, me.y + 1, me.z, 1.4, c); cam.x = me.x - cos(h.a) * 5.8; cam.z = me.z - sin(h.a) * 5.8; }
    me.yaw = cam.yaw = atan2(me.x - h.x - cos(h.a) * 3, me.z - h.z - sin(h.a) * 3);
    for (let i = 0; i < l.size; i++) {
      const a = h.a + (i - (l.size - 1) / 2) * .95, x = h.x + cos(a) * 4.6, z = h.z + sin(a) * 4.6, f = summon(l.foe.id, x, z); if (!f) { l.alive--; continue; }
      f.pupil = f.hunt = true; f.wait = 2.2; f.yaw = atan2(x - me.x, z - me.z); tube(new T.Vector3(x, 14, z), new T.Vector3(x, f.y, z), .9, c, .9); flash(x, f.y + 1, z, 2.4, c, .8);
    }
    play('thunder', .4); note(`${l.foe.name} ${l.size > 1 ? 'enter' : 'enters'} the arena!`, 2.4); nearby(); sayGoal();
  }
  function stepClass(dt) {
    if (!lesson || me.down) return; if (lesson.raise > 0) lesson.raise -= dt;
    if (!lesson.on && (lesson.left -= dt) <= 0) startFight();
    if (lesson?.won > 0 && (lesson.won -= dt) <= 0) endClass();
  }
  function pupilDown() { if (lesson && --lesson.alive <= 0) lesson.won = 1.3; }
  function stopClass() { if (!lesson) return; lesson.hall.light(false); lesson = null; }
  function endClass() {
    closeBook(); const {prof, hurt} = lesson; stopClass(); R.calm(); play('levelup', .4);
    lines.push({who: prof.short, text: (PRAISE[prof.id] || ['Well done.', 'Well done.'])[hurt ? 1 : 0] + ' Class dismissed.'});
    R.notify('attend', prof.id); lines.push(...R.lines()); refresh(); gather(); refresh(); save(); talk();
  }

  // ================================================================ the grimoire
  let level = 0, exercise = null, judged = false, strengthen = '', asking = null, facing = null, greeted = {}; // facing: the fire the book was opened for
  /** Professors and possible friends put a question from their own field, whatever the hero studies. */
  async function question(p) { if (!canAct()) return; if (reeling) return note('Your last spell backfired. Get your breath back first.', 2); asking = p; p.ask = R.asker(p.id); await openBook(); }
  function askedBy() {
    const p = asking, a = p?.ask; $('asker').hidden = !p && !facing; $('toclass').hidden = !p?.hall; if (facing) return $('asker').replaceChildren(el('b', {textContent: FACING[facing.kind]}), el('small', {textContent: 'A right answer puts this fire out, whatever the difficulty, and gives its full experience. After a wrong one it flares up, and you need some seconds to get your breath back.'})); if (!p) return;
    const need = a.next - a.respect, first = firstName(p);
    $('asker').replaceChildren(el('b', {textContent: `${p.short} asks a question from ${a.field}`}), ...(a.friend ? [el('span', {textContent: `Respect ${hearts(a.rank)} `}), el('small', {textContent: a.rank ? `${first} comes to help when you are in trouble on the way.${a.next ? ` ${need} more, and ${first} stays longer and heals more.` : ''}` : `${need} more, and ${first} walks with you and helps you on the way. Easy gives 1, moderate 2, hard 3.`})] : a.own ? [] : [el('small', {textContent: 'It gives the same experience as your own exercises. New spells stand only in your own book.'})]));
  }
  async function openBook(d = level) {
    if (!canAct()) return; if (reeling) return note('Your last spell backfired. Get your breath back first.', 2);
    if (!$('book').hidden) return; release(); state = 'book'; noteLeft = 0; $('note').style.opacity = 0; $('book').hidden = false; play('page', .5); tab('solve'); await deal(d);
  }
  function closeBook() { if ($('book').hidden) return; $('book').hidden = true; $('mine').blur(); if (state === 'book') state = 'play'; const p = asking; asking = facing = null; if (p?.earned) { p.earned = 0; gather(); refresh(); } hear(); }
  $('toclass').onclick = () => { const p = asking; closeBook(); if (p && !lesson) startClass(p); };
  $('shut').onclick = () => { if (!contest) return closeBook(); if ($('shut').dataset.sure) return handIn(); $('shut').dataset.sure = 1; $('shut').textContent = 'Really? Tap again'; setTimeout(() => { delete $('shut').dataset.sure; $('shut').textContent = contest ? 'Hand in' : 'Close'; }, 3000); };
  function tab(t) { for (const n of ['solve', 'spells', 'quests', 'calc', 'dust', 'result']) { $(n).hidden = t !== n; $('t' + n)?.classList.toggle('on', t === n); } if (t === 'dust') { $('tspells').classList.add('on'); listDust(); } if (t === 'spells') listSpells(); if (t === 'quests') listQuests(); if (t === 'calc') showCalc(); if (t === 'solve') fitBook(); }
  $('tsolve').onclick = () => tab('solve'); $('tspells').onclick = () => tab('spells'); $('tquests').onclick = () => tab('quests'); $('tcalc').onclick = () => tab('calc');
  /** The calculator knows the exercise, and hands its result over to the answer. */
  const abacus = Calc.page($('calc'), {open: () => !!exercise && !exercise.why && !judged && !contest, use: s => { const m = $('mine'); m.value = /[(,]\s*$/.test(m.value) ? m.value + s : s; tab('solve'); $('own').scrollIntoView({block: 'nearest'}); }});
  function showCalc() { abacus.question.replaceChildren(); if (exercise && !exercise.why && !judged) Tex.fill(abacus.question, exercise.question, {block: true}); abacus.refresh(); Tex.fit(abacus.question); }
  function tabs() {
    $('diff').replaceChildren(...['Easy', 'Moderate', 'Hard'].map((n, i) => { const other = asking && !asking.ask.own, s = other ? null : hero.next[i], b = el('button', {className: i === level ? 'on' : ''}, el('b', {textContent: n}), s ? `teaches ${s.name} (${s.effect || s.element})` : !hero.known.some(k => k.weapon) ? `${[2, 3, 6][i]} experience` : `+${i + 1} damage to a spell`); b.onclick = () => deal(i); return b; })); askedBy();
    const w = stable.find(m => m.id === hero.binding); $('bond').hidden = !w; if (w) $('bond').textContent = `${w.spell}: ${w.done} of ${w.proofs} hard exercises solved before the ${w.name}.${level < 2 ? ' Only hard ones count.' : ''}`;
    $('sitting').hidden = !contest; $('diff').hidden = !!contest; if (contest) $('bond').hidden = true;
  }
  async function deal(d) {
    level = d; judged = false; exercise = null; tabs(); $('said').hidden = $('next').hidden = $('hint').hidden = true; $('hintb').hidden = !!contest; $('mine').value = '';
    try { await chapter(source()); } catch { $('q').textContent = 'This chapter could not be fetched. Check the connection, then choose a difficulty again.'; $('opts').replaceChildren(); return; }
    const e = R.deal(d, source()); if (e.error) { $('q').textContent = e.error; return; }
    exercise = e; const real = contest?.paper[contest.i].year ? contest.paper[contest.i] : null; $('topic').textContent = real ? `International Mathematical Olympiad ${real.year}, Problem ${real.number}` : e.topic; $('byhand').textContent = real ? 'This is a real problem of the International Mathematical Olympiad, told in our own words. The answers to choose from and the explanations are ours. Lean has not checked them here.' : 'Written and checked by hand. Lean has not verified this one.'; $('solve').classList.toggle('words', !!e.why); $('own').hidden = !!e.why; $('byhand').hidden = !e.why; $('q').replaceChildren();
    if (e.why) $('q').append(...e.question.split('\n').map(t => { const l = el('span'); Tex.fill(l, t); return l; })); else Tex.fill($('q'), e.question, {block: true});
     Tex.fill($('tip'), e.hint); $('rules').replaceChildren(...e.formulas.map(t => { const d = el('div'), name = e.why && /^[^:;.=≅≤({[⟦]{2,70}[^\s:]:(?= )/.exec(t)?.[0] || '', s = el('span'); Tex.fill(s, t.slice(name.length)); d.append(...(name ? [el('b', {textContent: name})] : []), s); return d; })); $('hintb').textContent = e.why ? 'Hint and theorems' : e.formulas.length ? 'Hint and formulas' : 'Show a hint'; $('defs').replaceChildren(...e.definitions.map(t => { const li = el('li'); Tex.fill(li, t); return li; }));
    $('opts').replaceChildren(...e.options.map((o, i) => { const b = el('button'); if (e.why) Tex.fill(b, o); else Tex.fill(b, o, {answer: true, plain: e.pretty[i]}); b.onclick = () => answer(o, b); return b; })); $('solve').scrollTop = 0; fitBook(); if (!$('calc').hidden) showCalc();
  }
  function answer(text, button) {
    if (!exercise || judged) return; if (contest) return sheetAnswer(text, button);
    const court = trying(), wild = stable.find(m => m.id === hero.binding), p = asking, blaze = facing, o = R.answer(level, text, strengthen, blaze ? 'fire:' + blaze.kind : p?.id || ''); if (o.error) { said(o.error, false); return; }
    judged = true; if (p?.ask.friend && o.right) { p.ask = R.asker(p.id); p.earned = 1; } const key = $('opts').children[exercise.key]; key.classList.add('right'); if (!o.right && button) button.classList.add('wrong');
    refresh(); tabs(); play(o.levelUp ? 'levelup' : o.right ? 'solved' : 'fizzle', .5);
    let s;
    const picked = [...$('opts').children].indexOf(button);
    if (o.right) {
      s = blaze ? `Right, and the fire goes out. ${hero.level < 10 || o.levelUp ? `+${[2, 3, 6][level]} experience. ` : ''}` : p ? `${p.short}: “${p.ask.right}” ${hero.level < 10 || o.levelUp ? `+${[2, 3, 6][level]} experience. ` : ''}` : 'Correct. ';
      if (o.rankUp) s += p.ask.rank === 1 ? `${firstName(p)} respects you now, and will help you on the way. ` : `The respect grows: ${hearts(p.ask.rank)}. `;
      if (o.learned) s += `You learned ${o.learned.name}. ${o.learned.effectText || (o.learned.weapon ? `It is ${/^[aeiou]/.test(o.learned.element) ? 'an' : 'a'} ${o.learned.element} ${o.learned.shape}: it ${o.learned.elementText}.` : '')}`;
      if (POWER[o.learned?.effect]) s += ' It has a button of its own, above your spells.';
      if (o.empowered) s += `${o.empowered.name} grows stronger: +${o.bonus} damage.`;
      if (o.levelUp) { s += ` You reach level ${o.level}!`; note(`Level ${o.level}`, 4); flash(me.x, me.y + 1, me.z, 6, schoolColor(), 1); chapter().catch(() => {}); if (o.level === 8) s += ' There are creatures now that would carry you: see the end of the Spells page.'; const f = hero.figures?.find(f => f.level === o.level); if (f) s += ` You can draw the ${f.name} now.`; }
      if (o.cheer) s += ` Your creature${pets.length > 1 ? 's stay' : ' stays'} ${o.cheer} seconds longer and hit${pets.length > 1 ? '' : 's'} harder.`;
      if (wild && level === 2 && !o.bound) s += ` ${wild.name}: ${wild.done + 1} of ${wild.proofs}.`;
      s += because(picked);
    } else s = `${p ? `${p.short}: “${p.ask.wrong}”` : 'Not so.'}${verdict(picked)}${court ? ' João da Silva: “You see? Not without the machine.”' : wild && level === 2 ? ' ' + Beasts.WORDS[wild.id][1] : ''}`;
    $('next').textContent = p ? 'Another question' : 'Next exercise';
    if (court) {
      const q = trial(), n = q ? q.goals[1].done : 5; land.tribunal.set(true, n);
      if (o.right) { s += ` ${HEARD[n - 1][0]}: “${HEARD[n - 1][1]}”`; play('parry', .3); } if (!q) { then = flee; $('next').textContent = 'Hear the decision'; }
    }
    said(s, o.right); $('next').hidden = false; $('next').scrollIntoView({block: 'nearest'}); $('hintb').hidden = true; $('mine').blur(); save();
    if (blaze) { closeBook(); if (o.right) { quench(blaze); note(bare(s), 5); } else flareUp(blaze); }
    else if (o.backfired) { closeBook(); note(court ? `João da Silva: “You see? Not without the machine.” ${itWas()}` : `The spell backfires. ${itWas()}`, exercise.why ? 9 : 5); flash(me.x, me.y + 1, me.z, 1.6, '#ff4a2a'); }
    else if (o.bound) bound(wild);
    else if (o.right && foes.some(f => f.hunt && !f.dead) && o.learned) { closeBook(); note(bare(s), 5); }
  }
  // ---------------------------------------------------------------- the olympiad of the school: ten problems a day, from all six fields, against the clock
  let contest = null;
  /** Whose book is open: that of a field for the olympiad, of whoever asks, or the hero's own. */
  const source = () => contest ? contest.paper[contest.i].year ? 'imo' : 'field:' + contest.paper[contest.i].field : asking?.id || '', MEDALS = ['', 'Bronze', 'Silver', 'Gold'], KIND = ['easy', 'moderate', 'hard'], FELLOWS = [['Benedita Alves', .82, .7], ['Tomás Figueira', .7, .5], ['Raimundo Sá', .62, .9], ['Caetano Lima', .55, .4], ['Otília Prado', .75, .3], ['Zulmira Reis', .48, .8], ['Dinis Falcão', .38, .6]];
  const clockSay = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const NUMBERS = ['', 'one', 'two', 'three'], CHOCOLATE = ['bar of chocolate', 'bars of chocolate'];
  function contestDesk() {
    const O = here === 'school' ? null : R.olympiad(here), who = O?.host || 'Headmaster Lucas';
    if (R.sat()) { lines.push({who, text: O ? 'You have written today, here or somewhere else, and one a day is enough for any head. A new day begins after a night in a bed.' : 'You have written yours today. There is an olympiad every day, and a day begins after a night in a bed.'}); return talk(); }
    if (alive().some(f => f.hunt)) return; const key = O ? 'sat.' + here : 'sat', first = !deeds[key]; play('page', .4);
    if (O) lines.push(...(first ? O.open : [pick(O.again)]).map(text => ({who, text})));
    else lines.push(...(first ? [{who: 'Headmaster Lucas', text: 'Every day, before the bell, everybody sits down here. Ten problems from all six departments: four easy, four moderate and two hard. Nobody knows which ones, not even the departments.'}, {who: 'Headmaster Lucas', text: 'A right answer gives 7 points, and a quick one up to 3 more. You have one attempt for each. The medals are made of chocolate: one bar for bronze, two for silver, three for gold.'}] : [{who: 'Headmaster Lucas', text: pick(['Pencils up. Ten problems, one attempt each. The sand is running!', 'Ten problems, all six departments. Read them twice and answer once. Begin!', 'Good morning. The paper is fresh, and so is the chocolate. Begin!'])}]));
    if (!deeds.imo) lines.push({who, text: 'One more thing. The last problem, and sometimes the last two, are not ours. Sheets of paper keep falling out of the hourglass, with years on them that have not come yet: 1959, 1988, 2026.'}, {who, text: 'All of them say “International Mathematical Olympiad”. Whoever they were meant for had an hour and a half for each. You get answers to choose from, and more sand than usual.'});
    then = () => { deed(key, true); deed('imo', true); return sitContest(O); }; talk();
  }
  const then_ring = id => { const O = R.olympiad(id); if (O.name) note(`${O.name} ${/Askers$|Cells$/.test(O.name) ? 'are' : 'is'} held here today, ${SITES[id].where}. Sit down whenever you like.`, 5); };
  async function sitContest(O) {
    try { if (!R.has('imo.json')) R.file('imo.json', await fetchText('imo.json')); } catch { /* then the whole paper comes from the books */ }
    if (contest || state !== 'play') return; const c = R.contest(Math.floor(Math.random() * 2 ** 40), here); if (!c.paper) return; const S = land.seat || {x: land.DESK[0], z: land.DESK[1], yaw: PI};
    release(); endPowers(); if (steed) climbDown(true); me.x = S.x; me.z = S.z; me.y = ground(me.x, me.z); me.yaw = cam.yaw = S.yaw; cam.x = me.x + sin(S.yaw) * 5.8; cam.z = me.z + cos(S.yaw) * 5.8; cam.pitch = .2; asking = null; contest = {paper: c.paper, i: 0, t: 0, points: 0, marks: [], own: O};
    state = 'book'; noteLeft = 0; $('note').style.opacity = 0; $('book').hidden = false; $('book').classList.add('exam'); $('shut').textContent = 'Hand in'; toll(.3); tab('solve'); await deal(c.paper[0].difficulty);
  }
  /** The sand runs only while a problem lies on the desk. */
  function stepContest(dt) {
    if (!contest || state !== 'book') return; const p = contest.paper[contest.i]; if (exercise && !judged && !document.hidden) contest.t += dt; const k = contest.t / p.par, worth = k <= 1 ? 3 : k <= 2 ? 2 : k <= 3 ? 1 : 0;
    words($('sitting').children[0], p.year ? `Problem ${contest.i + 1} of 10: IMO ${p.year}, a real one` : `Problem ${contest.i + 1} of 10: ${p.field}, ${KIND[p.difficulty]}`); words($('sitting').children[1], clockSay(contest.t)); $('sitting').querySelector('i').style.transform = `scaleX(${clamp(1 - k / 3, 0, 1)})`; $('sitting').querySelector('.bar').title = `${7 + worth} points now`;
  }
  function sheetAnswer(text, button) {
    const p = contest.paper[contest.i], o = R.answer(p.difficulty, text, '', source()); if (o.error) return said(o.error, false); judged = true;
    const points = R.contestMark(o.right ? 1 : 0, contest.t); contest.points += points; contest.marks.push({field: p.year ? `IMO ${p.year}, Problem ${p.number} (${p.field})` : p.field, right: o.right, points, t: contest.t}); const picked = [...$('opts').children].indexOf(button); $('opts').children[exercise.key].classList.add('right'); if (!o.right && button) button.classList.add('wrong'); refresh(); play(o.levelUp ? 'levelup' : o.right ? 'solved' : 'fizzle', .5);
    let s = o.right ? `Correct, in ${clockSay(contest.t)}: ${points} points.${because(picked)}` : `Not so.${verdict(picked)}`; if (o.learned) s += ` You learned ${o.learned.name}.`; if (o.levelUp) s += ` You reach level ${o.level}!`; s += ` Together: ${contest.points}.`;
    said(s, o.right); $('next').textContent = contest.i < 9 ? 'Next problem' : 'Hand in the paper'; $('next').hidden = false; $('next').scrollIntoView({block: 'nearest'}); $('mine').blur();
  }
  const turnSheet = () => { if (!judged) return; if (contest.i >= 9) return handIn(); contest.i++; contest.t = 0; deal(contest.paper[contest.i].difficulty); };
  /** The papers are collected, and the results go up on the board. */
  function handIn() {
    const {marks, own: O} = contest, r = R.contestEnd(), [one, more] = O?.prize || CHOCOLATE; contest = null; exercise = null; delete $('shut').dataset.sure; $('shut').textContent = 'Close'; $('sitting').hidden = true; $('diff').hidden = false; save(); refresh(); toll(.3);
    const score = ([name, sure, fast]) => { let points = 0; for (let i = 0; i < 10; i++) if (Math.random() < sure - (i > 7 ? .25 : i > 3 ? .1 : 0)) points += 7 + Math.round(range(0, 1.5) + fast * 1.5); return {name, points}; }, medal = p => p >= 75 ? 3 : p >= 55 ? 2 : p >= 35 ? 1 : 0;
    const all = [...(O ? O.fellows.map((n, i) => [n, FELLOWS[i % 7][1], FELLOWS[i % 7][2]]) : FELLOWS).map(score), {name: hero.name || 'You', points: r.points, you: true}].sort((a, b) => b.points - a.points || !!b.you - !!a.you), rank = all.findIndex(a => a.you) + 1;
    const spoon = O?.spoon && rank === all.length, prize = r.medal ? `${MEDALS[r.medal]}! ${r.bars ? `You win ${NUMBERS[r.bars]} ${r.bars > 1 ? more : one}${r.bars < r.medal ? ', and more does not fit into your bag' : ''}.` : 'But nothing more fits into your bag.'}` : `No medal today. Bronze begins at 35 points.`;
    $('result').replaceChildren(el('h2', {textContent: O ? O.name : 'Results of the day'}), el('p', {className: 'prize', textContent: prize}), ...(r.bars ? [el('p', {textContent: `${O ? 'It does what chocolate does: it' : 'A bar'} brings back all your mana, and for a minute your spells hit harder. The brown button beside the potions.`})] : []), ...(spoon ? [el('p', {textContent: 'And, as the last of the list, you receive the Wooden Spoon. It is five feet long. People will ask about it for the rest of your life.'})] : []),
      el('table', {}, el('thead', {}, el('tr', {}, ...['', 'Name', 'Points', 'Medal'].map(t => el('th', {textContent: t})))), el('tbody', {}, ...all.map((a, i) => el('tr', {className: a.you ? 'you' : ''}, ...[i + 1, a.name, a.points, MEDALS[medal(a.points)]].map(t => el('td', {textContent: t})))))),
      ...(marks.length ? [el('p', {textContent: `Your paper: ${r.solved} of 10 solved, place ${rank} of ${all.length}.`}), el('ol', {}, ...marks.map(m => el('li', {className: m.right ? '' : 'no', textContent: `${m.field}: ${m.right ? `${m.points} points, ${clockSay(m.t)}` : 'not solved'}`})))] : []),
      el('button', {className: 'do red', textContent: O ? 'Get up' : 'Back to the courtyard', onclick: closeBook})); $('book').classList.remove('exam'); tab('result'); $('result').scrollTop = 0; play(r.medal ? 'levelup' : 'page', .5);
  }
  /** The formulas have room, and the answers columns wide enough for the longest one. */
  function fitBook() { if ($('book').hidden || $('solve').hidden || !exercise) return; Tex.fit($('q')); for (const d of $('rules').children) { d.style.fontSize = ''; if (d.scrollWidth > d.clientWidth + 1) d.style.fontSize = `${Math.max(.75, d.clientWidth / d.scrollWidth * .98)}em`; } if (exercise.why) return; const o = $('opts'); o.style.gridTemplateColumns = 'max-content'; const w = Math.max(118, ...[...o.children].map(b => b.offsetWidth)), all = o.clientWidth; o.style.gridTemplateColumns = ''; o.style.setProperty('--wide', `${Math.min(w, all)}px`); }
  document.fonts?.addEventListener?.('loadingdone', fitBook); addEventListener('resize', fitBook);
  const setting = () => `⟦${exercise.key}⟧`; // the right answer inside a sentence, set as a formula
  /** Exercises in words say why; ⟦w3⟧ stands for the reason that goes with the fourth answer. */
  const because = i => exercise.why?.[i] ? ` ⟦w${i}⟧` : '';
  const verdict = i => exercise.why ? `${i === exercise.key ? '' : because(i)} The right answer is the green one.${because(exercise.key)}` : ` The answer was ${setting()}.`;
  const bare = s => s.replace(/ ⟦w\d+⟧/g, ''); // for the notes outside the book
  const itWas = () => (exercise.why ? `The right answer was: ${exercise.pretty[exercise.key]}` : `The answer was ${exercise.pretty[exercise.key]}.`).replace(/[⟦⟧]/g, '');
  function said(s, good) { $('said').hidden = false; $('said').replaceChildren(...s.split(/⟦(w?\d+)⟧/).map((t, i) => { if (i % 2 === 0) return t; const x = el('span'); if (t[0] === 'w') { x.className = 'why'; Tex.fill(x, exercise.why[t.slice(1)]); } else Tex.fill(x, exercise.options[t], {answer: true, plain: exercise.pretty[t]}); return x; })); $('said').className = good ? 'good' : 'bad'; }
  $('next').onclick = () => { play('page', .4); if (contest) return turnSheet(); if (then) closeBook(); else deal(level); };
  $('hintb').onclick = () => { $('hint').hidden = false; $('hintb').hidden = true; fitBook(); $('hint').scrollIntoView({block: 'nearest'}); };
  $('own').onsubmit = e => { e.preventDefault(); const t = $('mine').value.trim(); if (t) answer(t); };
  function listSpells() {
    const rows = hero.known.map(s => {
      const nav = el('nav'); if (s.weapon) for (let i = 0; i < 4; i++) { const b = el('button', {textContent: i + 1, ariaLabel: `Put ${s.name} in slot ${i + 1}`, className: hero.slots[i]?.id === s.id ? 'on' : ''}); b.onclick = () => { R.slot(i, s.id); refresh(); listSpells(); save(); }; nav.append(b); }
      const row = el('div', {className: 'spell'}, el('i', {className: 'pic', innerHTML: Icons.spell(s)}), el('b', {textContent: (strengthen === s.id ? '★ ' : '') + s.name}), nav, el('small', {textContent: s.effect === 'growth' ? `${s.effectText} Now it is ${hero.more}%.` : s.weapon ? `${s.effect === 'combining' ? '' : `${s.element} ${s.shape}, `}${s.damage} damage, ${s.mana} mana, ${s.cooldown.toFixed(0)} s. ${s.effect === 'combining' ? '' : `It ${s.elementText}. `}${s.effectText}` : `${s.effectText} ${s.mana} mana.` + (s.cooldown ? ` Every ${s.cooldown.toFixed(0)} s.` : '')}));
      row.style.setProperty('--c', color(s.element)); if (s.weapon) row.children[1].onclick = () => { strengthen = strengthen === s.id ? '' : s.id; listSpells(); }; return row;
    });
    const jar = purse.dust || purse.known ? [el('button', {className: 'do soft', id: 'purse', textContent: `Magic dust: ${purse.dust} g`, onclick: () => { play('page', .4); tab('dust'); }})] : [];
    $('spells').replaceChildren(...jar, el('p', {textContent: rows.length ? 'The numbers put a spell on one of your four buttons. Tap a name to mark the spell that solved exercises make stronger.' : 'You know no spells yet. Solve an exercise, and it is yours to cast.'}), ...(hero.known.some(s => !s.shared) ? [] : [el('p', {id: 'later', textContent: `Every class grows in its own way. Yours gets this, from level 7 on, for hard exercises: ${Powers.SAY[hero.field]}.`})]), ...rows, ...stableRows());
  }

  /** The jar of dust, and the four things it can be put into. */
  function listDust() {
    const p = purse = R.items(), free = p.dust - p.owed, ten = hero.level >= 10, SAY = {Wand: 'Few wizards have one. Yours begins as a stick.', Grimoire: 'It has asked for this since page one.', Robe: 'The thread tightens by itself.', Hourglass: 'One grain fewer, every time you turn it.'};
    const rows = p.items.map((t, i) => {
      const why = !t.cost ? 'Finished' : `${t.cost} g`, b = el('button', {className: 'wide', textContent: why, disabled: !t.can, ariaLabel: t.cost ? `Enchant the ${t.name} for ${t.cost} grams` : `The ${t.name} is finished`, onclick: () => { if (!R.enchant(i)) return; refresh(); listDust(); save(); play('levelup', .5); flash(me.x, me.y + 1, me.z, 4, '#ffe08a', .8); const s = $('dustsay'); s.hidden = false; s.className = 'good'; s.textContent = `${t.rank || t.name !== 'Wand' ? `Your ${t.name.toLowerCase()} is stronger now` : 'You have a wand now. Every spell goes through it'}: ${t.effect}.`; s.scrollIntoView({block: 'nearest'}); }});
      const row = el('div', {className: 'spell'}, el('i'), el('b', {}, t.name + ' ', el('span', {className: 'pips', textContent: '✦'.repeat(t.rank) + '✧'.repeat(t.max - t.rank), role: 'img', ariaLabel: `${t.rank} of ${t.max}`})), el('nav', {}, b), el('small', {textContent: `${SAY[t.name]} Each star: ${t.effect}.`})); row.style.setProperty('--c', '#d9a521'); return row;
    });
    $('dust').replaceChildren(el('h2', {textContent: `Magic dust: ${p.dust} g`}), el('p', {textContent: 'Only the great creatures of the sea and the air leave it behind: the dragons, Tiamat, and the three in the open sea.'}), ...(p.owed && p.dust ? [el('p', {textContent: `${min(p.owed, p.dust)} g of it are set aside. The people who light the school’s lamps are paid in dust, and the jar is empty.`})] : []), el('p', {textContent: 'For one gram an elf says a blessing over you.'}),
      el('p', {textContent: ten ? `You can put ${free ? `${free} g` : 'dust'} into your things. The first star costs 1 g, the second 2, the third 3.` : 'At level 10 you can put it into your things, and make yourself a wand.'}), el('p', {id: 'dustsay', role: 'status', hidden: true}), ...rows);
  }
  function listQuests() {
    const now = goal?.q.id, rows_ = hero.quests.length, rows = [...hero.quests].sort((a, b) => (b.id === now) - (a.id === now) || a.side - b.side).map(q => {
      const g = stepOf(q), later = g && !doable(g);
      const now_ = q.id === now, pick = now_ || later || rows_ < 2 ? [] : [el('button', {textContent: 'Follow this quest', onclick: () => { follow = q.id; refresh(); listQuests(); }})];
      return el('div', {className: 'quest' + (now_ ? ' now' : '')}, el('b', {textContent: q.title}), el('p', {textContent: q.summary}), el('ul', {}, ...q.goals.map(g => el('li', {className: g.done >= g.count ? 'done' : '', textContent: g.text + (g.count > 1 ? ` (${min(g.done, g.count)} of ${g.count})` : '')}))), ...(later ? [el('small', {textContent: !R.open('school') && [homes[g.target], q.region].includes('school') ? 'The school is closed to you for now.' : 'This leads to a place that is not built yet.'})] : []), ...pick);
    });
    if (hero.later.length) rows.push(el('div', {className: 'quest'}, el('b', {textContent: 'Further away'}), el('p', {textContent: 'These side journeys are waiting for you. They are not built yet.'}), el('ul', {}, ...hero.later.map(q => el('li', {textContent: q.title})))));
    if (hero.friends.length) rows.push(el('div', {className: 'quest'}, el('b', {textContent: 'Friends'}), el('p', {textContent: 'Nobody walks with you before they respect you. Answer their questions to earn it. Whoever has one heart helps you on the way.'}), ...hero.friends.map(f => el('p', {textContent: `${hearts(f.rank)} ${f.name.split(',')[0]}, ${f.field}${f.next ? `: ${f.next - f.respect} more for the next heart` : ''}`}))));
    $('quests').replaceChildren(...(rows.length ? rows : [el('p', {textContent: 'No open quests. New ones come with higher levels.'})]), el('div', {className: 'quest'}, el('b', {textContent: 'Sleep'}), el('p', {textContent: F(23) > 1 ? `This is day ${F(23)} without sleep, and only ${left_(F(23))} of your mana is there. One night in a bed brings all of it back.` : 'After a day without sleep only half of your mana is left, after two days a third, and so on. One night in a bed brings all of it back. The hours over a book hardly count.'})), el('div', {className: 'quest'}, el('b', {textContent: 'The olympiad of the day'}), el('p', {textContent: (R.sat() ? 'You have taken part today. After a night’s sleep there is another one.' : 'It is waiting for you in the courtyard of the school: ten problems, and medals made of chocolate.') + (hero.medals.some(n => n) ? ` So far: ${hero.medals.map((n, i) => n ? `${n} ${MEDALS[i + 1].toLowerCase()}` : '').filter(Boolean).reverse().join(', ')}.` : '')})));
  }

  // ================================================================ chess: nobody chooses how strong the other side is, and nobody is told before the end
  let rival = null;
  const games = id => deeds['chess.' + id] || {won: 0, drawn: 0, lost: 0};
  const chess = Chess.page($('chess'), {sound: n => play(n, .4), keep: moves => { const g = games(rival.id); deed('chess.' + rival.id, {...g, now: {...g.now, moves}}); }, done: gameOver});
  function sitAtBoard(f) {
    release(); const g = games(f.id), known = g.now || g.won + g.drawn + g.lost; play('page', .4); lines.push({who: f.short, text: g.now ? pick(Chess.WAITING) : known ? pick(Chess.AGAIN) : f.chess.hello}); then = () => openBoard(f); talk();
  }
  function openBoard(f) {
    let g = games(f.id); if (!g.now) { g = {...g, now: {level: 1 + Math.floor(Math.random() * Chess.STRENGTH.length), side: Math.random() < .5 ? 1 : -1, moves: []}}; deed('chess.' + f.id, g); }
    rival = f; state = 'chess'; noteLeft = 0; $('note').style.opacity = 0; $('prompt').hidden = true; $('chess').hidden = false; $('chesswho').textContent = `Chess with ${f.short}`; $('chessend').hidden = $('chessagain').hidden = true; $('chessgive').hidden = false; chess.open({...g.now, name: f.short});
  }
  function gameOver(result, how) {
    const f = rival, g = games(f.id), level = g.now?.level || 1, key = 'day.' + f.id, prize = result > 0 && !deeds[key], got = {won: g.won + (result > 0), drawn: g.drawn + !result, lost: g.lost + (result < 0)}; deed('chess.' + f.id, got); let more = '', gain = result > 0 && hero.level < 10 ? '+1 experience.' : '';
    if (result > 0 && R.chessWon()) { refresh(); gain += ` You reach level ${hero.level}!`; chapter().catch(() => {}); }
    if (prize) { deed(key, true); const sweet = level > 2, n = R.gift(sweet ? 1 : 2) + (level > 4 ? R.gift(1) : 0); more = !n ? `${f.short} wanted to give you something, but your bag is full.` : n > 1 ? `${f.short} gives you two bars of chocolate.` : sweet ? `${f.short} gives you a bar of chocolate.` : `${f.short} gives you a loaf of bread.`; R.tick(0); save(); } else if (result > 0) more = 'There is one prize a day. The next one comes after a night in a bed.';
    refresh(); save(); play(result > 0 ? 'levelup' : result ? 'fizzle' : 'solved', .4); $('chessend').hidden = $('chessagain').hidden = false; $('chessgive').hidden = true; delete $('chessgive').dataset.sure; $('chessgive').textContent = 'Give up';
    $('chessend').replaceChildren(el('b', {textContent: result > 0 ? 'Checkmate. You win!' : result ? how ? 'You have given up.' : 'Checkmate. You have lost.' : how}), el('p', {textContent: `${f.short}: “${result > 0 ? f.chess.loses : result ? how ? Chess.GIVEN : f.chess.wins : Chess.DRAWN}”`}), ...[gain, more].filter(Boolean).map(t => el('p', {textContent: t})), el('p', {textContent: `That was strength ${level} of ${Chess.STRENGTH.length}: ${Chess.GRADES[level]}. Next time it will be drawn again.`}), el('p', {textContent: `Your games here: ${got.won} won, ${got.drawn} drawn, ${got.lost} lost.`})); $('chessagain').scrollIntoView?.({block: 'nearest'});
  }
  function leaveBoard() { chess.close(); $('chess').hidden = true; if (state === 'chess') state = 'play'; rival = null; delete $('chessgive').dataset.sure; $('chessgive').textContent = 'Give up'; play('page', .3); save(); refresh(); nearby(); }
  $('chessshut').onclick = leaveBoard; $('chessagain').onclick = () => { play('page', .4); openBoard(rival); };
  $('chessgive').onclick = () => { const b = $('chessgive'); if (b.dataset.sure) return chess.giveUp(); b.dataset.sure = 1; b.textContent = 'Really? Tap again'; setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Give up'; } }, 3000); };

  // ================================================================ menu and title
  // ---------------------------------------------------------------- the bag: twenty places, and every single thing takes one
  const GOODS = {
    potion: ['Potion', 'Drink', 'Gives back almost half of your health, even in the middle of a fight.'], chocolate: ['Chocolate', 'Eat', 'All your mana, and for a minute your spells hit harder. The sweets of the other schools do the same.'],
    bread: ['Bread', 'Eat', 'A little health. Only when nothing is hunting you: one does not run and chew.'], meat: ['Meat', 'Eat', 'A good piece of health. Only when nothing is hunting you, or it wants some, too.'],
    water: ['Water', 'Drink', 'About a third of your mana.'], wine: ['Wine', 'Drink', 'More than half of your mana. After that the world sways for half a minute, and so does your aim.']};
  let chosen = '';
  function openBag() { if (state !== 'play' || me.down) return; release(); state = 'bag'; chosen = ''; play('page', .4); $('bag').hidden = false; drawBag(); }
  function closeBag() { $('bag').hidden = true; state = 'play'; play('page', .3); refresh(); save(); if (lines.length) talk(); }
  function drawBag(say = '') {
    const b = R.bag(), all = b.things.flatMap((t, i) => Array.from({length: t.count}, () => [t.id, i])), used = all.length; if (chosen && !b.things.some(t => t.id === chosen && t.count)) chosen = '';
    $('bagsay').textContent = b.room ? `${used} of ${b.places} places are taken.` : `All ${b.places} places are taken. You cannot carry anything more.`;
    let first = true; $('places').replaceChildren(...Array.from({length: b.places}, (_, i) => { const t = all[i]; if (!t) return el('span'); const on = t[0] === chosen && first, x = el('button', {ariaLabel: GOODS[t[0]][0], className: on ? 'on' : '', innerHTML: Icons.thing(t[0])}); if (t[0] === chosen) first = false; x.onclick = () => { chosen = t[0]; play('page', .2); drawBag(); }; return x; }));
    const g = GOODS[chosen], n = b.things.findIndex(t => t.id === chosen); $('thing').replaceChildren(...(g ? [el('b', {textContent: `${g[0]} (${b.things[n].count})`}), el('p', {textContent: say || g[2]}), el('nav', {}, el('button', {className: 'do', textContent: g[1], onclick: () => consume(n)}), el('button', {className: 'do soft', textContent: 'Leave it behind', onclick: () => { R.discard(n); play('page', .3); R.tick(0); drawBag(); }}))] : [el('p', {textContent: say || (used ? 'Tap something to eat it, drink it or leave it behind.' : 'Nothing in here but crumbs and a pencil.')})]));
  }
  function consume(n) {
    const id = chosen, food = id === 'bread' || id === 'meat', full = food || id === 'potion' ? F(0) >= F(1) : F(13) >= F(14), hunted = alive().some(f => f.hunt), done = R.consume(n); R.tick(0);
    if (!done) return drawBag(reeling ? 'Your last spell backfired. Get your breath back first.' : food && hunted ? 'Not now! Something is hunting you.' : id === 'wine' && F(19) > 0 ? 'One is enough. The Grimoire has just asked whether you are two people.' : full ? (food || id === 'potion' ? 'You are in perfect health. Keep it.' : 'Your mana is full. Keep it.') : 'Not now.');
    play('solved', .3); if (id === 'chocolate') warned.sweet = 1; drawBag({potion: 'That did you good.', chocolate: 'Your mana is full, and you feel encouraged.', bread: 'Crusty. You feel better.', meat: 'That will do until supper.', water: 'Cold and clear.', wine: 'Warm. The floor has begun to lean a little.'}[id]);
  }
  $('bagshut').onclick = closeBag;

  function openMenu() { if (state !== 'play') return; release(); save(); state = 'menu'; $('menu').hidden = false; $('other').hidden = !found; if (found) $('other').textContent = `Load the newer game instead: ${found.who}`; $('newname').value = hero.name; $('named').textContent = ''; openMenuSay(); }
  function openMenuSay() { $('menusay').textContent = `${found ? 'A newer game of yours was saved on another device. Going back to the game replaces it. ' : ''}${hero.name ? hero.name + ', ' : ''}${hero.title}, level ${hero.level}. ${hero.solved} of ${hero.attempts} exercises solved, ${hero.known.length} spells.`; }
  $('other').onclick = () => { const h = found; if (R.load(h.text)) { R.load(saved.text); $('menusay').textContent = 'That game could not be read.'; $('other').hidden = true; return; } found = null; put(h); saved = h; $('menu').hidden = true; begin(false); };
  function closeMenu() { if (found) { found = null; dirty.add(heroId); } $('menu').hidden = true; state = 'play'; if (lines.length) talk(); }
  $('resume').onclick = closeMenu;
  /** The name can be typed on the title page and changed in the menu at any time. */
  $('rename').onsubmit = e => { e.preventDefault(); R.name($('newname').value); hero = R.hero(); $('newname').value = hero.name; $('newname').blur(); save(); openMenuSay(); $('nm').textContent = hero.name || hero.title; $('named').textContent = hero.name ? `Your hero is called ${hero.name} now.` : 'Your hero has no name now.'; };
  const soundSay = () => { $('sound').textContent = 'Sound: ' + (sound.on ? 'on' : 'off'); };
  $('sound').onclick = () => { sound.on = !sound.on; box.set('mathmagic.sound', sound.on); soundSay(); if (!sound.on) { music(''); } else wake(); }; soundSay();
  $('leave').onclick = () => { found = null; save(); push(); playing = false; $('menu').hidden = true; title(); };
  const ICONS = {
    algebra: 'M24 5l16.5 9.5v19L24 43 7.500 33.500v-19zM24 5v38M7.500 14.500l33 19M40.500 14.500l-33 19', geometry: 'M24 6L43 39H5zM24 17a11 11 0 1 0 .01 0M24 6v33', analysis: 'M31 8c-5-5-9 0-9 7l3 18c0 8-5 11-9 7M6 24h9M33 24h9',
    probability: 'M8 14l16-8 16 8v20l-16 8-16-8zM8 14l16 8 16-8M24 22v20M15 24.500v.1M15 31.500v.1M32 29v.1M24 14v.1', combinatorics: 'M10 12l28 4L30 38 12 34zM10 12l20 26M38 16L12 34M10 12v.1M38 16v.1M30 38v.1M12 34v.1', statistics: 'M4 40h40M5 38c10 0 11-28 19-28s9 28 19 28M24 10v30M15 40V28M33 40V28'};
  const FIELDS = [['algebra', 'Algebrist', 'Groups, rings, symmetry'], ['geometry', 'Geometer', 'Curves, manifolds, curvature'], ['analysis', 'Analyst', 'Limits, measure, equations'], ['probability', 'Probabilist', 'Chance, chains, martingales'], ['combinatorics', 'Combinatorist', 'Counting, graphs, designs'], ['statistics', 'Statistician', 'Samples, tests, regression']];
  const picture = id => { const s = el('span', {className: 'pic'}); s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`; return s.firstChild; };
  const LATER = {algebra: 'flight', geometry: 'creatures called by drawing', analysis: 'doubles of yourself', probability: 'a coin of luck', combinatorics: 'three spells in one', statistics: 'more life and mana'};
  let making = false, moving = false, called = '', dropping = '', news = '';
  $('fields').replaceChildren(...FIELDS.map(([id, name, say], i) => {
    const b = el('button', {}, picture(id), el('b', {textContent: name}), el('span', {textContent: say}), el('small', {textContent: 'Later: ' + LATER[id]}));
    b.onclick = () => { R.start(i, Math.floor(Math.random() * 2 ** 40)); R.name(called || $('heroname').value); heroId = 'h' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); saved = null; begin(true); }; return b;
  }));
  /** Who is there already, the one played last in front, and room for one more. */
  function showHeroes() {
    if (state !== 'title') return; const all = roster(); if (!all.length) { making ||= 'alone'; dropping = ''; } else if (making === 'alone' && !called && !$('heroname').value) making = false; // the first heroes may come in from the store a moment later
    $('band').hidden = making || moving; $('fresh').hidden = !making || moving; $('ferry').hidden = !moving; $('move').hidden = moving; $('take').hidden = !all.length; $('back').hidden = !moving && !(making && all.length); $('back').textContent = all.length ? 'Back to your heroes' : 'Back'; $('drop').hidden = !all.length || !!making || moving; $('drop').textContent = dropping ? 'Keep them all' : 'Remove a hero'; $('old').hidden = !resettled || !!all.length && !moving;
    $('bandsay').textContent = dropping ? 'Which hero should be removed?' : news || (all.length > 1 ? 'Who goes into the jungle today?' : 'Welcome back.');
    $('heroes').replaceChildren(...all.map((h, i) => {
      const [id, title] = FIELDS[h.field] || FIELDS[0], name = h.name || 'No name yet', sure = dropping === h.id, b = el('button', {className: dropping ? 'drop' : i ? '' : 'last'}, picture(id), el('b', {textContent: name}), el('span', {textContent: sure ? 'Tap again to remove for good' : `${title}, level ${h.level}`})); if (!i) b.id = 'go';
      b.onclick = () => { if (!dropping) return choose(h); if (!sure) { dropping = h.id; return showHeroes(); } remove(h); }; return b;
    }), ...(dropping ? [] : [el('button', {id: 'another', onclick: () => { making = true; called = ''; $('heroname').value = ''; showHeroes(); showName(); }}, el('i', {textContent: '+'}), el('b', {textContent: 'New hero'}), el('span', {textContent: 'With any of the six fields'}))]));
  }
  function choose(h) { if (R.load(h.text)) { $('bandsay').textContent = `The game of ${h.name || 'this hero'} could not be read. The others are not affected.`; return; } saved = h; heroId = h.id; begin(false); }
  function remove(h) { put({id: h.id, at: Date.now(), gone: true, text: ''}); if (box.get(KEY)?.id === h.id || h.id === 'save' && !box.get(KEY)?.id) box.set(KEY, null); dirty.add(h.id); push(); dropping = ''; saved = roster()[0] || null; making = false; showHeroes(); showName(); }
  /** The line for the name closes once a name has been written. */
  function showName() { $('who').hidden = !!called; $('calledline').hidden = !called; $('called').textContent = called; $('ask').textContent = called ? `What will ${called} study?` : 'What will your hero study?'; }
  function showKept() { $('kept').textContent = away === 'there' ? 'Your heroes are kept in your Claude account. You find them on every device where you sign in with it.' : away === 'here' ? 'Your heroes are kept in this browser only. Take a copy now and then.' : ''; }
  $('who').onsubmit = e => { e.preventDefault(); called = $('heroname').value.replace(/[{}|<>]/g, '').replace(/\s+/g, ' ').trim(); $('heroname').blur(); showName(); };
  $('recall').onclick = () => { $('heroname').value = called; called = ''; showName(); $('heroname').focus(); };
  $('back').onclick = () => { making = moving = false; called = ''; $('heroname').value = ''; showHeroes(); showName(); };
  // ---------------------------------------------------------------- all heroes in one file or one text, to be sent to oneself and read again elsewhere
  const parcel = () => JSON.stringify({game: 'MathMagic', heroes: roster()}), told = (text, good) => { $('ferrysay').textContent = text; $('ferrysay').className = good ? 'good' : ''; };
  const wrapped = t => btoa(String.fromCodePoint(...new TextEncoder().encode(t))).replace(/.{76}/g, '$&\n'), opened_ = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/[^\w+/=]/g, '')), c => c.codePointAt(0)));
  $('move').onclick = () => { moving = true; dropping = ''; told(''); $('parcel').value = ''; $('send').hidden = !!window.claude; showHeroes(); };
  $('send').onclick = async () => {
    const f = new File([parcel()], 'mathmagic-heroes.txt', {type: 'text/plain'});
    try { if (navigator.canShare?.({files: [f]})) { await navigator.share({files: [f], title: 'MathMagic heroes'}); return told('Open that file here, on this page, on the other device.', true); } } catch (e) { if (e?.name === 'AbortError') return; }
    const a = el('a', {href: URL.createObjectURL(f), download: f.name}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); told('The file mathmagic-heroes.txt is in your downloads. Send it to yourself, and open it on this page on the other device.', true);
  };
  $('copy').onclick = async () => { const t = wrapped(parcel()); try { await navigator.clipboard.writeText(t); told('Copied. Paste it into an e-mail to yourself, and from there into the box below on the other device.', true); } catch { $('parcel').value = t; $('parcel').select(); told('Copy the text in the box below, all of it.', true); } };
  function unpack(text) {
    let list; try { const t = text.trim(); list = JSON.parse(t.startsWith('{') ? t : opened_(t)).heroes; if (!Array.isArray(list)) throw 0; } catch { return told('There are no heroes in that. Take the whole text, or the file as it was sent.'); }
    const {fresh, same} = lodge(list); $('parcel').value = ''; showHeroes(); told(fresh ? `${fresh === 1 ? 'One hero has' : fresh + ' heroes have'} arrived.${same ? ' The others were here already.' : ''}` : same ? 'These heroes are here already, and nothing newer came with them.' : 'There are no heroes in that.', !!fresh);
  }
  /** Lets heroes from elsewhere in. One that is here already only changes if the other is newer. */
  function lodge(list) {
    let fresh = 0, same = 0; for (const x of list.slice(0, 200)) {
      const id = String(x?.id), h = /^[\w-]{1,40}$/.test(id) && x.at < 1e14 ? record(x, id) : null, mine = heroes[id]; try { if (!h || h.gone || !JSON.parse(h.text).hero) continue; } catch { continue; }
      if (mine && !mine.gone && mine.at >= h.at) { same++; continue; } if (mine?.gone) h.at = Date.now(); put(h); dirty.add(id); fresh++;
    }
    push(); saved = roster()[0] || null; making = false; return {fresh, same};
  }
  // ---------------------------------------------------------------- the game page at a new address: the heroes come over from the old one (Web/ferry.js)
  const OLD = 'https://eniodesousa.github.io/MathMagic-Game-Page/', resettled = !window.claude && location.protocol === 'https:' && !/github\.io$|claude/.test(location.hostname);
  if (location.href.startsWith(OLD)) navigator.serviceWorker?.register('ferry.js').catch(() => { /* then by file, as from any device */ });
  $('old').onclick = () => { $('old').textContent = 'One moment…'; location.href = OLD + '#bring'; };
  async function unload() {
    const m = /^#(?:(?:en|pt)&heroes=([tz])([\w-]+)|bring|nobody)$/.exec(location.hash); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* the address stays long */ }
    let n = {fresh: 0, same: 0}; try {
      const bytes = Uint8Array.from(atob((m[2] || '').replace(/-/g, '+').replace(/_/g, '/')), c => c.codePointAt(0)), body = m[1] === 'z' ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')) : bytes;
      n = lodge(JSON.parse(await new Response(body).text()).heroes);
    } catch { /* nobody came */ }
    if (n.fresh || n.same) { news = n.fresh === 1 ? 'Your hero has moved in here, with everything learned so far.' : n.fresh ? `Your ${n.fresh} heroes have moved in here, with everything learned so far.` : ''; return showHeroes(); }
    moving = true; showHeroes(); told('No heroes came along from the old address. They live in the browser they were played in. If you have a copy of them, open it here.');
  }
  $('open').onclick = () => $('file').click(); $('file').onchange = async () => { const f = $('file').files[0]; $('file').value = ''; if (f) unpack(f.size < 8e6 ? await f.text() : ''); };
  $('unpack').onclick = () => unpack($('parcel').value);
  $('drop').onclick = () => { dropping = dropping ? '' : 'one'; showHeroes(); };

  function title() {
    climbDown(true); dismiss(); clearFoes(); show3d('trail'); Art.nightfall(land, false); clearFolk(); ride = null; trip = null; $('chart').hidden = $('gatelock').hidden = $('draw').hidden = $('end').hidden = true; then = null; calling = 0; asked = false; lines.length = 0; state = 'title'; news = ''; $('title').hidden = false; $('hud').hidden = true; $('dark').style.opacity = 0; music('');
    if (me.body) scene.remove(me.body.root); me.body = Art.hero('#2f6fff'); scene.add(me.body.root); me.x = -38; me.z = Art.pathZ(-38) - .6; me.y = ground(me.x, me.z); me.yaw = -PI / 2 - .25; me.up = 0; me.down = 0;
    for (const [id, x, z] of [['saci', -33.2, -1.7], ['lobisomem', -30.5, 1.9], ['cuca', -28.4, -.7]]) { const f = summon(id, x, Art.pathZ(x) + z); if (f) f.yaw = PI / 2 + .15; }
    $('heroname').value = called = dropping = ''; making = moving = false; showHeroes(); showName(); showKept();
  }
  async function begin(fresh) {
    const ship = !fresh && saved?.place === 'ship', place = ship ? 'river' : !fresh && saved?.place && BUILD[saved.place] ? saved.place : 'trail'; deeds = fresh ? {} : {...(saved?.deeds || oldDeeds())};
    climbDown(true); dismiss(); wake(); clearFoes(); show3d('trail'); begunFrom = saved?.at || 0; playing = true; purse = null; $('title').hidden = true; $('hud').hidden = false; refresh();
    scene.remove(me.body.root); me.body = Art.hero(schoolColor()); scene.add(me.body.root);
    Object.assign(me, {lock: 0, down: 0}); stand(''); aim = false; target = null; strengthen = ''; warned = {}; greeted = {}; tired = {}; asking = null; calm = 0;
    R.tick(0); state = 'play'; lines.length = 0; R.notify('travel', 'trail'); refresh(); Art.nightfall(land, nightNow()); if (place !== 'trail' && R.open(place)) arrive(place, true, ship ? 'ship' : ''); else { clearFlock(); if (escorting()) muster(); gather(); populate(); } hud(); stepCamera(1); me.body.root.position.set(me.x, me.y, me.z); me.body.root.rotation.y = me.yaw; me.body.update(.016, 0, 0, 0, false, false); hear(); save();
    if (fresh) note('Your book has no spells yet. Open the grimoire and solve an exercise.', 7); else { R.rest(0, here); note(land.name, 3); }
    chapter().catch(() => {}); if (!window.claude && !/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); // else some browsers clear away what has not been visited for a week
  }
  let fire = null;
  /** A guide's fire beside the path. It stays until one goes somewhere else. */
  function lightFire(x, z) {
    fire ||= (() => { const g = new T.Group(), b = {root: g, skin: Art.skinOf()}; Art.limb(b, [...[0, 1, 2, 3, 4].map(i => Art.piece(Art.rod(.07, .09, 1, 5), '#5a3a24', [cos(i * 1.26) * .25, .14, sin(i * 1.26) * .25], [sin(i * 1.26) * 1.25, 0, -cos(i * 1.26) * 1.25])), ...[0, 1, 2, 3, 4, 5, 6].map(i => Art.piece(Art.ball(.16, 0), '#8a8078', [cos(i * .9) * .62, .06, sin(i * .9) * .62])), ...[0, 1, 2, 3].map(i => Art.piece(Art.cone(.17 - i * .02, .75 - i * .08, 5), i % 2 ? '#ffb02e' : '#ff7a1f', [cos(i * 1.6) * .13, .48, sin(i * 1.6) * .13], [0, i, 0], [1, 1, 1], true))]); const s = new T.Sprite(new T.SpriteMaterial({map: Art.dotTex, color: '#ff9a3a', transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending})); s.position.y = .7; s.scale.setScalar(4.5); g.add(s); return g; })();
    fire.position.set(x, ground(x, z), z); land.group.add(fire);
  }
  function wakeUp() {
    const p = lesson?.prof; me.down = 0; if (flock.length) return regroup('You wake up beside the fire. Everybody is here, and everybody is well. Try again.');
    const guide = here === 'trail' && mates.find(m => m.guide);
    if (guide) { const x = clamp(me.x, -52, 52), z = Art.pathZ(x); R.rest(1, here); R.calm(); clearFoes(); dismiss(); stand(''); me.x = x; me.z = z; me.y = ground(x, z); cam.x = x + 5.8; cam.z = z; gather(); populate(); refresh(); save(); lightFire(x + 1.6, Art.pathZ(x + 1.6) + 1.4); }
    else if (here === 'trail' || !land.entry.safe) { arrive('town', true, 'inn'); R.rest(1, here); } else { R.rest(1, here); R.calm(); clearFoes(); dismiss(); calling = 0; land.call?.(false); stand('safe'); aim = false; if (here === 'valley' || here === 'ocean') land.enter(R.flag, R.boss(here)); if (here === 'cavern') prepare(); if (land.realm) prepareRealm(); gather(); populate(); refresh(); save(); }
    $('dark').style.opacity = 0;
    if (p) { lines.push(abroad() ? abroad().carried[0] : {who: p.short, text: 'I stopped the class. Nobody dies in my hall. Rest, read, and come back when you are ready.'}); talk(); }
    else if (guide) note(`You wake up beside a small fire. ${guide.name.split(/[ ,]/)[0]} has kept it burning all night. The path goes on from here.`, 5);
    else note(land.woke || (here === 'castle' ? "You wake up beside Luzia's fire. Her people carried you out." : here === 'river' ? 'You wake up in front of Zefa\'s house. She pulled you out with a boat hook.' : hero.level < 5 && here === 'town' ? 'You wake up at the inn. You need not walk alone: Jacira, Caetano and Tião with his cart are waiting at the trail gate.' : 'You wake up at the inn. Somebody carried you here.'), 5);
  }

  // ================================================================ every frame
  let last = performance.now(), slow = 0, frames = 0, spent = 0, still_ = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const real = min(.05, (now - last) / 1000); spent += now - last; last = now;
    // keep it smooth: fewer pixels when frames take too long
    if (state === 'chess') frames = spent = 0;
    if (++frames === 40) { const ms = spent / frames; frames = spent = 0; if (!document.hidden) { if (ms > 27 && sharp > .75) { sharp = max(.75, sharp * .85); fit(); } else if (ms > 27 && !thinned) { thinned = land.thinned = true; land.thin(); } else if (ms < 17.2 && sharp < min(devicePixelRatio || 1, 2) && ++slow > 12) { slow = 0; sharp = min(min(devicePixelRatio || 1, 2), sharp * 1.08); fit(); } } }
    if (!window.mathmagicDebug?.freeze) advance(real, now); if (state !== 'chess' || !(still_++ % 30)) gl.render(scene, camera); // under the chessboard nothing moves, and the opponent needs the time to think
  }
  /** One step of everything but the drawing. */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function advance(real, now) {
    if (found && state === 'play') openMenu();
    if (document.body.dataset.state !== state) document.body.dataset.state = state;
    const dt = state === 'play' ? real : state === 'book' ? real * .05 : state === 'title' ? real * .6 : 0; // in the field, time only crawls while you read
    clock += dt;
    stepContest(real); if (state === 'voyage') stepTrip(real);
    if (state === 'ride') {
      clock += real; R.tick(0); stepRide(real); if (ride) { me.body.root.position.set(me.x, me.y, me.z); me.body.root.rotation.set(0, me.yaw, 0); me.body.update(real, clock, 0, 0, false, false); stepCamera(real); drawFolk(real); }
    } else if (state === 'title') {
      const px = -35.5, pz = Art.pathZ(-36); camera.position.set(px - 8.4, 1.9 + sin(clock * .2) * .15, pz + 1.9 + sin(clock * .12) * .8); camera.lookAt(px + 6, 2.9, pz - .2);
      me.body.root.position.set(me.x, me.y, me.z); me.body.root.rotation.y = me.yaw; me.body.update(dt, clock, 0, 0, false, false);
      for (const f of foes) { f.y = ground(f.x, f.z); drawFoe(f, dt, real); }
    } else if (dt > 0) {
      R.tick(dt); hud();
      if (F(19) > 0 && !still) { const k = min(1, F(19) / 4); cam.yaw += cos(clock * 1.5) * .2 * k * dt; cam.pitch = clamp(cam.pitch + sin(clock * 1.1) * .06 * k * dt, -.45, .9); } // wine
      stepMe(dt); for (const f of foes) if (!f.dead) stepFoe(f, dt); stepShots(dt); R.tick(0);
      const keep = R.past(dt); if (keep) { past.set(keep, {x: me.x, z: me.z, foes: alive().map(f => [f.h, f.x, f.z, f.wind, f.wait])}); if (past.size > 40) past.delete(past.keys().next().value); }
      sighted = quiz?.copies ? null : sight().foe; if (sighted) { target = sighted; seen = 2.5; } else if (!target || target.dead || (seen -= dt) < 0) target = null; // the panel shows whatever was under the cross last
      if ((facingWait -= dt) <= 0) {
        facingWait = .25; const near = alive().filter(f => f.hunt && hypot(f.x - me.x, f.z - me.z) < 40); R.facing([...new Set([...near.map(f => f.d.id), ...(lesson ? [lesson.foe.id] : [])])].join('\n'), near.length ? 1 : 0);
        calm = near.length || lesson ? 0 : calm + .25; if (calm > 8 && calm < 1e6) { R.calm(); calm = 1e6; } minds(); music(foes.some(f => f.d.boss && !f.dead) ? 'boss' : near.length ? 'battle' : below() ? 'school' : land.music); nearby(); sayGoal();
      }
      stepClass(dt); stepDeep(dt); stepRealm(dt); stepVillage(); stepHaunt(); stepFlock(dt); stepHelp(dt); stepMates(dt); stepPets(dt); stepCall(dt); stepBlasts(dt); stepHeads(dt); stepBeads(dt); stepBeams(dt); stepLamp(dt); stepOrgan(dt); stepCensus(dt); stepReckon(dt); stepWander(dt); stepGrind(dt);
      if (respawn > 0 && (respawn -= dt) <= 0) populate();
      stepPower(dt); if (steed && me.down) climbDown(true); if (me.down > 0 && (me.down -= dt) <= 0) wakeUp();
      me.body.root.position.set(me.x, me.y + me.up, me.z); me.body.root.rotation.y = me.yaw; if (steed) drawSteed(dt); else me.body.root.rotation.x = 0; me.body.update(dt, clock, wings && me.up > .3 ? 0 : me.speed, steed ? 0 : max(0, me.roll), warded, reeling);
      me.body.root.rotation.z = me.down > 0 ? min(1.45, (3.2 - me.down) * 2.4) : 0;
      stepCamera(dt); for (const f of foes) drawFoe(f, dt, dt); drawFolk(dt); drawDens(dt); drawPets(dt); drawPower(dt); drawGuide();
    } else R.tick(0);
    for (const f of foes) if (f.dead > .75) vanish(f); foes = foes.filter(f => !(f.dead > .75));
    const fxdt = state === 'menu' || state === 'talk' ? 0 : state === 'book' ? real * .3 : real;
    for (const e of effects) { e.life -= fxdt; if (e.life <= 0) { scene.remove(e.mesh); e.mesh.material.dispose(); } else e.step(e.life / e.all); }
    for (let i = effects.length; i--;) if (effects[i].life <= 0) effects.splice(i, 1);
    for (let i = 0; i < COUNT; i++) { const s = sparks[i]; if (s.life <= 0) { sp[i * 3 + 1] = -99; continue; } s.life -= fxdt; s.vy -= s.fall * fxdt; s.x += s.vx * fxdt; s.y += s.vy * fxdt; s.z += s.vz * fxdt; const k = max(0, s.life / s.all); sp[i * 3] = s.x; sp[i * 3 + 1] = s.y; sp[i * 3 + 2] = s.z; sc[i * 3] = s.r * k; sc[i * 3 + 1] = s.g * k; sc[i * 3 + 2] = s.b * k; }
    sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
    for (const f of floaters) { f.age += real; const p = onScreen(f.x, f.y + f.age * 1.1, f.z); f.e.hidden = !p; if (p) { f.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; f.e.style.opacity = clamp(2.2 - f.age * 2, 0, 1); } }
    while (floaters.length && floaters[0].age > 1.1) floaters.shift().e.remove();
    if (noteLeft > 0 && (state === 'play' || state === 'title' || state === 'ride') && (noteLeft -= real) <= 0) $('note').style.opacity = 0;
    // while the book is open, the fight stays in the part of the screen that is left
    const sheet = state === 'book', port = innerWidth < innerHeight, r = sheet ? $('sheet').getBoundingClientRect() : null, want = sheet ? (port ? r.height : r.width) / 2 : 0; cam.shift += (want - cam.shift) * min(1, real * 10);
    if (cam.shift > 1) camera.setViewOffset(innerWidth, innerHeight, port ? 0 : cam.shift, port ? cam.shift : 0, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
    land.haunt?.update(clock + now / 4000, min(.1, real), me); land.update(clock + now / 4000, camera.position, me); crackle(land.fires && state !== 'menu' && state !== 'title' ? land.near(me.x, me.z) : 0);
  }
  title(); titleUp(); requestAnimationFrame(frame); unload().finally(() => { $('wait').hidden = true; });
  const hot = window.claude?.hot; hot?.ready?.(d => { const h = record(d?.saved, String(d?.saved?.id || 'save')); if (h && h.at >= (heroes[h.id]?.at || 0)) { put(h); showHeroes(); } });

  window.mathmagicDebug = {chess, games, openBoard, rival: () => rival, usePower, wings: () => wings, doubles: () => doubles, coins: () => coins, endPowers, openSheet, joinDot, sheet: () => sheet, askSpirit, haunts, openBag, faceFire, embers, burning: () => blazeStep(), deeds: () => deeds, stage: () => stage(), askGate, realmQuest, lungs: v => (v === undefined ? lungs : lungs = v), clockLeft: v => (v === undefined ? clockLeft : clockLeft = v), contestDesk, flock: () => flock, deepStep, faces: () => faces, askFace, question, asking: () => asking, aide: () => aide, steed: () => steed, pets: () => pets, drawn: () => drawn, dens: () => dens, stable: () => stable, rideOut, climbDown, keepIn, ground, scene, skies, sight, lookTo, quiz: () => quiz, beads: () => beads, beams: () => beams, lamp: () => lamp_, organ: () => organ_, census: () => census_, reckon: () => reckon_, wander: () => wander_, grind: () => grind_, struck, unmask, settle, due, rings: () => rings_, blasts: () => blasts, trip: () => trip, bout: () => bout, trying, sail, ride: () => ride, nightNow, aboard, gl, use, folk: () => folk, mates: () => mates, lesson: () => lesson, here: () => here, arrive, goal: () => goal, startFight, land: () => land,  cast, roll, jump, turnBack, input, shots: () => shots, run: s => { for (let i = 0; i < s * 60; i++) advance(1 / 60, performance.now()); },  save, chapter, refresh, exercise: () => exercise, me, cam, foes: () => foes, R, hero: () => hero, state: () => state, summon, F};
})();
