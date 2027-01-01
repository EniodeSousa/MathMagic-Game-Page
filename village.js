// Água Fria, "Cold Water": a village off the jungle trail, on the day it burns. Twenty fires, one well, one bucket, and a black track in the grass
// that comes down from the hill. 1 unit is 1 metre; the trail is at -x, the well in the middle, and the maize climbs the hill at +x.
const Village = (() => {
  const T = THREE, PI = Math.PI, {piece, join, box, ball, rod, cone} = Art, {smooth} = Kit;
  const GATE = -46, TOP = 57, WALL = '#ead9b8', DIRT = '#b98a5c', CHAR = '#1c1512', STRAW = '#d9b25a', WOOD = '#6a4530', STONE = '#a89c8c';
  const height = (x, z) => 9 * smooth(24, 62, x) + 16 * smooth(60, 84, x) + 5 * smooth(25, 52, Math.abs(z)) * (.7 + .3 * Math.sin(x * .09 + (z > 0 ? 1 : 4))) + .16 * Math.sin(x * .3) * Math.cos(z * .27);
  /** Where the fire came from: a band of black grass, narrow at the top of the hill and wide at the bottom. */
  const trackZ = x => 2.4 * Math.sin(x * .13), scorched = (x, z) => x < 22 ? 0 : (1 - smooth(.7, 1.25, Math.abs(z - trackZ(x)) / (1.6 + 5.5 * (1 - smooth(24, 58, x))))) * smooth(22, 27, x);

  // [x, z, which way the door looks, what the walls are painted with]
  const HOUSES = [[-11, -13.6, PI, '#c8593a'], [0, -15.8, PI, '#2c5fa8'], [11, -13.6, PI, '#3f8f6a'], [-11, 13.6, 0, '#d9952b'], [0, 15.8, 0, '#b8455a'], [11, 13.6, 0, '#2c5fa8'], [21.5, -9.6, PI / 2, '#fbf5e6'], [21.5, 9.6, PI / 2, '#8a5a33']];
  const at = ([x, z, turn], a, b) => [x + Math.cos(turn) * a + Math.sin(turn) * b, z - Math.sin(turn) * a + Math.cos(turn) * b];
  const FIRES = [...[[-33, -4.1], [-33, 0], [-33, 4.1], [-26, -2.9], [-24.6, 2.8]].map(([x, z], i) => ({x, z, kind: 'road', r: i < 3 ? 1.95 : 1.4})),
    ...HOUSES.map(h => { const [x, z] = at(h, 0, -3.7); return {x, z, kind: 'house', r: .95, house: h}; }),
    ...[[28, -7], [29, 5.6], [34.5, -1.5], [38, 7.4], [40, -7.6], [45.5, 1.6], [51.5, -.6]].map(([x, z]) => ({x, z, kind: 'field', r: 1.3}))];
  /** Who runs about: how far from the well, how fast, and behind which door they wait until its fire is out. */
  const RUNNERS = [[5.2, 1, -1], [7.6, -1.15, -1], [6.4, .9, 6], [8.3, -1, 8], [5.8, 1.2, 9], [7, 1.05, 11]];

  function build() {
    const S = Kit.site(height, 1887), {group, out, solids, r, add, put, wallOf, pour, many} = S;

    // ---------------------------------------------------------------- the sky, blue behind the smoke
    const sky = S.dome((g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); [[0, '#2f7fd0'], [.3, '#6fb4ea'], [.45, '#cfe8f0'], [.5, '#fff0cf'], [.53, '#b8c79a'], [1, '#6f8a5a']].forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, 0, w, h);
      for (let L = 0; L < 3; L++) { g.fillStyle = ['#8fb0b4', '#5f927c', '#3a7052'][L]; g.beginPath(); g.moveTo(0, h * .6); for (let x = 0; x <= w; x += 8) { const a = x / w * 2 * PI; g.lineTo(x, 506 + L * 10 - (70 - L * 17) * Math.max(0, .4 + .35 * Math.sin(a * (3 + L) + L * 2 + 1) + .25 * Math.sin(a * (7 + 2 * L)))); } g.lineTo(w, h * .6); g.fill(); }
    });
    const hemi = new T.HemisphereLight('#f2f6ff', '#6f7a4a', 2), key = new T.DirectionalLight('#fff0cc', 2.3), blaze = new T.PointLight('#ff8a3a', 0, 60, 1.4); key.position.set(-30, 50, 26); blaze.position.set(0, 7, 0); group.add(hemi, key, blaze);
    const [grass, dry, dirt, char, plough] = ['#5f9146', '#93a04e', DIRT, CHAR, '#8a5f3c'].map(c => new T.Color(c));
    const plain = [], land_ = S.terrain(190, 130, 150, 104, 14, 0, (c, x, z) => {
      c.copy(grass).lerp(dry, r(0, .8)); const n = r(-.5, .5), road = x < -8 ? Math.abs(z) : 99, square = Math.hypot(x, z) + n;
      if (x > 24 && x < 58 && Math.abs(z) < 13) c.lerp(plough, .75 * (Math.sin(z * 2.2) * .3 + .7));
      c.lerp(dirt, Math.max(1 - smooth(2.2, 3.6, road + n), .9 * (1 - smooth(10, 14, square)), .8 * (1 - smooth(1.6, 3, x > 0 && x < 27 ? Math.abs(z) + n : 99)))); plain.push(c.r, c.g, c.b); c.lerp(char, .95 * Math.min(1, scorched(x, z + n * .8) + .2 * r(0, 1) * scorched(x, z)));
    }), soils = [new T.Float32BufferAttribute(plain, 3), land_.geometry.attributes.color];

    // ---------------------------------------------------------------- the gate, and a sign that has heard every joke
    put([...[-1, 1].map(s => piece(rod(.2, .26, 6.2, 7), WOOD, [0, 3.1, s * 3.3])), piece(rod(.13, .13, 7.4, 6), WOOD, [0, 5.9, 0], [PI / 2, 0, 0]), ...[-1, 1].map(s => piece(rod(.03, .03, .5, 4), '#d9c79a', [0, 5.65, s * 1.5]))], GATE + 7, 0); for (const s of [-1, 1]) solids.push({x: GATE + 7, z: s * 3.3, r: .35});
    S.board(3.8, .86, GATE + 6.86, height(GATE + 7, 0) + 5, 0, -PI / 2, (g, w, h) => { g.fillStyle = '#8a5a33'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf0d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 54px "IM Fell Double Pica", Georgia, serif'; g.fillText('ÁGUA FRIA', w / 2, h * .54); });

    // ---------------------------------------------------------------- the houses: whitewash and clay, one roof for the bad days and one for the good
    const bad = [], good = [], set = (list, pieces, x, z, turn) => { const g = join(pieces); g.applyMatrix4(new T.Matrix4().makeRotationY(turn).setPosition(x, height(x, z), z)); list.push(piece(g, null)); };
    HOUSES.forEach(([x, z, turn, trim], i) => {
      const chapel = i === 6, barn = i === 7, tall = chapel ? 3.7 : 2.9, wall = barn ? '#9a6b42' : chapel ? '#fbf5e6' : WALL, slab = (c, y, tilt, s, w = 5.9, d = 3.2) => piece(box(w, .24, d), c, [0, y, s * 1.35], [s * tilt, 0, 0]);
      put([piece(box(5.2, tall, 4.4), wall, [0, tall / 2, 0]), piece(box(5.3, .5, 4.5), trim, [0, .25, 0]), piece(cone(3.1, 1.75, 4), wall, [0, tall + .8, 0], [0, PI / 4, 0], [1, 1, .85]), piece(box(1.35, 2.15, .1), '#2a1a14', [0, 1.08, -2.21]), ...[-.78, .78].map(s => piece(box(.16, 2.3, .16), trim, [s, 1.12, -2.24])), piece(box(1.75, .18, .18), trim, [0, 2.28, -2.24]),
        ...[-1.75, 1.75].flatMap(s => [piece(box(.85, .85, .08), '#33241c', [s, 1.65, -2.21]), piece(box(.4, .95, .07), trim, [s - .62, 1.65, -2.25]), piece(box(.4, .95, .07), trim, [s + .62, 1.65, -2.25])]),
        ...(chapel ? [piece(box(1.5, 2.2, .8), wall, [0, tall + 1.7, -1.7]), piece(box(.7, .95, .84), '#33241c', [0, tall + 1.9, -1.7]), piece(cone(.24, .42, 8), '#c9a24a', [0, tall + 1.85, -1.7]), piece(box(.1, .9, .1), WOOD, [0, tall + 3.2, -1.7]), piece(box(.5, .1, .1), WOOD, [0, tall + 3.35, -1.7])] : [])], x, z, turn);
      set(good, [slab(STRAW, tall + .95, .62, 1), slab('#cfa54c', tall + .95, .62, -1), piece(rod(.17, .17, 5.9, 6), '#b98a3e', [0, tall + 1.86, 0], [0, 0, PI / 2])], x, z, turn);
      set(bad, [slab('#3a2a20', tall + .95, .62, i % 2 ? 1 : -1, 5.9), slab('#4a3626', tall + .95, .62, i % 2 ? -1 : 1, 2.5), ...[-2.4, -1.2, 0, 1.2, 2.4].flatMap(a => [-1, 1].map(s => piece(rod(.07, .08, 3.3, 5), CHAR, [a, tall + .9, s * 1.32], [s * (PI / 2 + .62), 0, 0]))), piece(rod(.1, .1, 5.7, 6), CHAR, [0, tall + 1.85, 0], [0, 0, PI / 2]),
        piece(new T.CircleGeometry(1.25, 14), '#2a1d17', [0, 2.75, -2.29], [0, PI, 0], [1, .62, 1]), ...[-1.75, 1.75].map(s => piece(new T.CircleGeometry(.62, 10), '#3a2a20', [s, 2.35, -2.24], [0, PI, 0], [1, .8, 1]))], x, z, turn);
      const c = [[-2.5, -2.1], [2.5, -2.1], [2.5, 2.1], [-2.5, 2.1]].map(([a, b]) => at([x, z, turn], a, b)); c.forEach(([a, b], k) => wallOf(a, b, ...c[(k + 1) % 4], .55)); wallOf(...at([x, z, turn], -1.6, 0), ...at([x, z, turn], 1.6, 0), 1.4);
    });
    // ---------------------------------------------------------------- the well in the middle, with everything else that people carried out in time
    put([...Array.from({length: 12}, (_, i) => piece(box(.62, .95, .42), i % 2 ? STONE : '#b8ab9a', [Math.cos(i * PI / 6) * 1.15, .45, Math.sin(i * PI / 6) * 1.15], [0, -i * PI / 6 + PI / 2, 0])), piece(rod(1, 1, .06, 16), '#5fb8d6', [0, .55, 0]), ...[-1, 1].map(s => piece(rod(.09, .1, 2.8, 6), WOOD, [s * 1.35, 1.4, 0])), piece(rod(.09, .09, 2.7, 6), '#8a5a33', [0, 2.3, 0], [0, 0, PI / 2]), piece(rod(.018, .018, 1.2, 4), '#d9c79a', [.2, 1.7, 0]), piece(rod(.2, .16, .3, 9), '#c98a4e', [.2, 1.05, 0]), piece(cone(1.9, .8, 4), STRAW, [0, 3.1, 0], [0, PI / 4, 0], [1, 1, .7])], 0, 0); solids.push({x: 0, z: 0, r: 1.55});
    put([piece(box(1.1, .5, .7), '#8a5a33', [0, .25, 0]), piece(box(1.14, .1, .74), '#6a4530', [0, .52, 0]), piece(box(.7, .5, .1), '#e2b04a', [.1, .82, .1], [0, .3, 0]), piece(box(.5, .3, .04), '#7fb4d8', [.1, .84, .04], [0, .3, 0]), piece(rod(.2, .16, .3, 9), '#b8553a', [1, .15, .2]), piece(rod(.2, .16, .3, 9), '#b8553a', [1.4, .15, -.2]), piece(box(1.6, .12, .8), '#c8593a', [-1.5, .4, .2], [0, .4, .05]), ...[-.6, .6].map(s => piece(box(.1, .4, .7), WOOD, [-1.5 + s, .2, .2 - s * .4], [0, .4, 0]))], -4.6, -5, .5); solids.push({x: -4.6, z: -5, r: 1.2});
    put([piece(box(.62, .08, .6), '#a8683a', [0, .5, 0]), piece(box(.62, .8, .07), '#a8683a', [0, .9, .3], [-.12, 0, 0]), ...[-1, 1].flatMap(s => [-.25, .25].map(b => piece(rod(.03, .04, .5, 5), WOOD, [s * .26, .25, b]))), ...[-1, 1].map(s => piece(new T.TorusGeometry(.5, .035, 4, 12, 1.2), WOOD, [s * .27, .5, 0], [0, PI / 2, 4.1]))], -6.6, 8.2, .75); solids.push({x: -6.6, z: 8.2, r: .4});
    // the hammock between two houses, which comes out when there is time to lie in it
    put([-1, 1].map(s => piece(rod(.09, .12, 2.2, 6), WOOD, [s * 1.7, 1.1, 0])), -5.5, 13.8); for (const s of [-1, 1]) solids.push({x: -5.5 + s * 1.7, z: 13.8, r: .25});
    set(good, [...Array.from({length: 11}, (_, i) => { const u = i / 5 - 1; return piece(box(.32, .05, .95 - .5 * u * u), i % 2 ? '#fbf3e0' : '#e2557a', [u * 1.45, .75 + .62 * u * u, 0], [0, 0, u * .75]); }), ...[-1, 1].map(s => piece(rod(.02, .02, .4, 4), '#d9c79a', [s * 1.62, 1.6, 0], [0, 0, -s * .8]))], -5.5, 13.8, 0);
    // a pen, and three goats who have decided not to take part in this
    for (const [x, z, w, turn] of [[10.4, 4.6, 5, 0], [12.9, 6.6, 4, PI / 2], [7.9, 6.6, 4, PI / 2]]) put([-1, 0, 1].map(s => piece(rod(.06, .08, 1.1, 5), WOOD, [s * w / 2, .55, 0])).concat([.45, .85].map(y => piece(box(w, .08, .06), '#8a5a33', [0, y, 0]))), x, z, turn);
    wallOf(7.9, 4.6, 12.9, 4.6, .3); wallOf(12.9, 4.6, 12.9, 8.6, .3); wallOf(7.9, 4.6, 7.9, 8.6, .3);
    [[9.2, 6.4, .6, '#f4efe2'], [10.8, 7.2, 2.3, '#8a5a3c'], [11.7, 5.9, -1, '#33302e']].forEach(([x, z, turn, c]) => put([piece(box(.42, .42, .9), c, [0, .62, 0]), piece(box(.24, .28, .36), c, [0, .95, -.55]), piece(cone(.05, .22, 4), '#e9e2d0', [-.08, 1.18, -.48], [.5, 0, 0]), piece(cone(.05, .22, 4), '#e9e2d0', [.08, 1.18, -.48], [.5, 0, 0]), piece(cone(.06, .2, 4), '#e9e2d0', [0, .74, -.64], [PI, 0, 0]), ...[-.14, .14].flatMap(a => [-.32, .32].map(b => piece(rod(.05, .04, .42, 4), c, [a, .21, b])))], x, z, turn));

    // ---------------------------------------------------------------- the maize, and the rocks at the top of it, where the black track begins
    const maize = join([piece(rod(.035, .05, 2, 5), '#7fae4a', [0, 1, 0]), ...[0, 1, 2, 3, 4].map(i => piece(box(.75, .03, .11), i % 2 ? '#6fa53f' : '#8fbf52', [Math.cos(i * 2.4) * .32, .5 + i * .3, Math.sin(i * 2.4) * .32], [0, -i * 2.4, .5])), piece(rod(.08, .06, .32, 6), '#ffd24a', [.12, 1.25, .04], [0, 0, -.3]), piece(cone(.08, .4, 5), '#e6cf8a', [0, 2.15, 0])]), dead = join([piece(rod(.03, .05, 1.1, 5), CHAR, [0, .5, 0], [.1, 0, .12]), piece(box(.5, .03, .07), '#2a1f1a', [.2, .6, 0], [0, .4, -.7])]);
    let deadOnes, healthy; { const alive = [], burnt = [], before = []; for (let x = 26; x < 56; x += 1.35) for (let z = -12.6; z <= 12.6; z += 1.45) { const X = x + r(-.2, .2), Z = z + r(-.2, .2), k = scorched(X, Z); if (Math.abs(z) < 1.2 && x < 30 || FIRES.some(f => f.kind === 'field' && Math.hypot(f.x - X, f.z - Z) < 2.3)) continue; if (k > .35) { before.push([X, Z, r(.75, 1.15)]); if (r() < .5) burnt.push([X, Z, r(.7, 1.1)]); } else alive.push([X, Z, r(.75, 1.15)]); } many(maize, alive, ['#ffffff', '#f2ffd9', '#e6f2c4'], true); many(dead, burnt, ['#ffffff']); deadOnes = out.children.at(-1); many(maize, before, ['#ffffff', '#f2ffd9'], true); healthy = out.children.at(-1); }
    { const L = [], q = Art.random(5); for (let i = 0; i < 34; i++) { const a = q(-1, 1), k = q(.9, 2.6); L.push(piece(ball(k, 0), ['#6f6660', '#5a524e', '#857a70'][i % 3], [q(0, 7), q(-.4, 2.4) + (1 - Math.abs(a)) * 1.4, a * 9.5], [i, i * 2, 0], [1, .85, 1.1])); }
      L.push(piece(box(.9, 1.9, .5), '#120c0a', [-.75, 1.4, .1], [.15, .2, .1]), piece(box(.5, 1.5, .3), '#ff6a2a', [-.72, 1.25, .1], [.15, .2, .1], [1, 1, 1], true)); put(L, TOP + 2.4, trackZ(TOP), 0); for (let k = -4; k <= 4; k++) solids.push({x: TOP + 3 + Math.abs(k) * .3, z: trackZ(TOP) + k * 2.3, r: 2.2}); }
    const scrap = [], charred = []; set(scrap, [piece(rod(.1, .1, .1, 8), '#c9764a', [0, .06, 0], [.4, 0, .3]), piece(rod(.05, .05, .24, 6), '#a85a34', [.1, .07, .05], [1.2, .4, 0]), piece(box(.5, .03, .3), '#8f98a4', [-.3, .05, .2], [0, .6, .06])], 43.4, trackZ(43.4) - 2.4, 0);

    // ---------------------------------------------------------------- around it all, the forest, which has been lucky with the wind
    const F = Art.flora, room = (x, z, d) => x < -20 ? Math.abs(z) > 7.4 + d * .4 : x > 23 ? Math.abs(z) > 14.5 + d * .4 && x < 74 : Math.abs(z) > 20.5 + d * .3, areas = [[-58, -34, -20, 34], [-22, -42, 24, 42], [22, -40, 74, 40]];
    many(F.jatoba(0), S.wood(66, .8, 1.5, areas, 3.4, .5, room), ['#ffffff', '#e6f2dc', '#d4ecd6']); many(F.jatoba(1), S.wood(46, .7, 1.4, areas, 3.2, .5, room), ['#ffffff', '#dcecd4']); many(F.palm, S.wood(30, .8, 1.2, areas, 2.6, .28, room), ['#ffffff', '#ecf6d8']);
    many(F.fern, S.wood(150, .6, 1.4, areas, 1.1, 0, (x, z) => room(x, z, -3)), ['#ffffff', '#dff0d0'], true); many(F.banana, S.wood(22, .8, 1.3, [[-20, -21, 24, -18], [-20, 18, 24, 21]], 1.6, 0, () => true), ['#ffffff', '#f0ffd8']);
    // logs across the road, and what lies under every fire
    FIRES.forEach((f, i) => {
      set(bad, Array.from({length: 7}, (_, k) => piece(new T.CircleGeometry(.75 + (k % 3) * .3, 9), CHAR, [Math.cos(k * 2.2) * .8, .05 + k * .004, Math.sin(k * 2.2) * .8], [-PI / 2, 0, k])), f.x, f.z, i);
      if (f.kind === 'road') set(charred, [piece(rod(.26, .3, 3.4, 7), '#2a1d17', [0, .28, 0], [PI / 2, 0, .1]), piece(rod(.14, .2, 1.8, 6), '#3a2a20', [.5, .5, .4], [.9, .4, .7]), piece(rod(.1, .14, 1.4, 5), CHAR, [-.4, .5, -.7], [.5, 1, -.8])], f.x, f.z, i * .3);
      else set(good, Array.from({length: 9}, (_, k) => piece(cone(.07, .3 + (k % 3) * .12, 4), k % 2 ? '#7fc24a' : '#a6d85a', [Math.cos(k * 2.4) * (.3 + k * .1), .16, Math.sin(k * 2.4) * (.3 + k * .1)], [.2, k, .15])), f.x, f.z, i);
    });
    pour(); const mesh = l => { const g = new T.Group(); g.add(new T.Mesh(join(l), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))); out.add(g); return g; }, burnt = mesh(bad), mended = mesh(good), rivet = mesh(scrap), logs_ = mesh(charred);

    // ---------------------------------------------------------------- the fires
    const flames = []; FIRES.forEach((f, i) => {
      const q = Art.random(40 + i), n = f.kind === 'house' ? 5 : 8, spread = f.kind === 'road' ? 1.5 : f.kind === 'field' ? 1.15 : .75; f.lit = false; f.k = 0; f.flare = 0; f.y = height(f.x, f.z);
      for (let k = 0; k < n; k++) { const a = k * 2.4, d = spread * Math.sqrt(k / n); flames.push({f, x: f.x + Math.cos(a) * d, y: f.y, z: f.z + Math.sin(a) * d, s: q(.75, 1.15) * (k ? 1 - .35 * d / spread : 1.45), p: q(0, 9)}); }
      if (f.house) { const tall = f.house === HOUSES[6] ? 3.7 : 2.9; for (let k = 0; k < 7; k++) { const [x, z] = at(f.house, -2.3 + k * .77, q(-.5, .5)); flames.push({f, x, y: f.y + tall + 1.2, z, s: q(.8, 1.4), p: q(0, 9)}); } }
      const s = {x: f.x, z: f.z, r: 0}; solids.push(s); f.solid = s;
    });
    const fire = new T.InstancedMesh(join([piece(cone(.5, 1.7, 6), '#ff5a1f', [0, .8, 0], [0, 0, 0], [1, 1, 1]), piece(cone(.42, 1.25, 6), '#ff9a2e', [.06, .62, -.2]), piece(cone(.3, .85, 5), '#ffd84a', [-.04, .45, -.36]), piece(cone(.3, .85, 5), '#ffd84a', [.04, .45, .36]), piece(cone(.2, .5, 5), '#fff6c4', [.4, .28, .05])]), new T.MeshBasicMaterial({vertexColors: true, fog: false}), flames.length); fire.frustumCulled = false; group.add(fire);
    const cloud = (n, color, size, opacity, blending) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); const m = new T.Points(g, new T.PointsMaterial({map: Art.dotTex, color, size, transparent: true, opacity, depthWrite: false, blending})); m.frustumCulled = false; group.add(m); return m; };
    const PUFFS = 9, smoke = cloud(FIRES.length * PUFFS + 24, '#2f2826', 5.2, .34, T.NormalBlending), glows = cloud(FIRES.length, '#ff7a2a', 9, .5, T.AdditiveBlending), sparks = cloud(90, '#ffb04a', .16, .95, T.AdditiveBlending); smoke.renderOrder = 2; let few = 1;

    // ---------------------------------------------------------------- those who run about, because standing still would mean looking at it
    const crowd = RUNNERS.map(([R, w, door], i) => { const b = School.person('neighbour' + i); group.add(b.root); return {b, R, w, door, a: i * 1.05, out: 0, x: 0, z: 0}; });
    let last = 0, panic = 1, wild = 1, base = null; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), V = new T.Vector3();
    const fog = new T.Fog('#e6ecd8', 60, 210); let stage = 'saved';
    /** Smoke over everything while it burns: from the colours of the day, or the night, that has just been set. */
    function mood(k) {
      base ||= [sky.material.color.clone(), fog.color.clone(), hemi.color.clone(), key.color.clone()]; const by = (c, b, tint, amount) => c.copy(b).lerp(new T.Color(b).multiply(new T.Color(tint)), amount);
      by(sky.material.color, base[0], '#d8683a', k * .85); by(fog.color, base[1], '#a85a3a', k * .9); by(hemi.color, base[2], '#ffb48a', k); by(key.color, base[3], '#ff9a5a', k); fog.near = 60 - 38 * k; fog.far = 210 - 95 * k;
    }
    return {group, sky, name: 'Água Fria', fog, music: 'jungle', solids, ground: height, fires: FIRES,
      wild: {count: 0, spot: Kit.spotIn([[-19, -19, 23, -17.5], [-19, 17.5, 23, 19], [27, -13, 55, -9], [27, 9, 55, 13], [-44, -6, -37, 6]], solids)},
      doors: [{to: 'trail', x: GATE + 1.6, z: 0, r: 3.6, say: 'Back to the jungle trail'}], entry: {'': [GATE + 5, 0, -PI / 2], safe: [GATE + 5, 0, -PI / 2], bed: [-11, 8.2, PI]},
      acts: FIRES.map((f, i) => ({x: f.x, z: f.z, r: f.r + 1.9, run: 'douse', i, say: 'Put out this fire'})),
      places: () => ({pipa: [-19.4, 1.6, -26, 0], generosa: [-5.9, 7.5, -2, 2], zebedeu: [2.5, -1.5, -4, -2], filo: [7, 3.4, 0, 0]}),
      looks: [], seen: [
        {x: 0, z: 0, r: 3, say: 'Look into the well', who: 'The well', text: ['The water is very cold. There is one bucket, and the bucket has a hole.', 'No spell in your book is any use here. The Grimoire says that fire like this burns on nonsense, and that only a right answer takes it away.'], now: flag => stage === 'calm' ? ['The water is very cold, and so clear that you can see your own hat at the bottom. There is one bucket, and nobody has ever needed two.'] : flag('water_saved') && ['The water is very cold. There is a new bucket, and people have written their names on it, so that nobody ever has to look for it.']},
        {burnt: true, x: 43.4, z: trackZ(43.4) - 2.4, r: 2.4, say: 'Look at the thing in the ashes', who: 'In the ashes', text: ['A copper rivet, as long as a finger, and a bent piece of sheet metal. It is still hot. Nobody in this village owns anything that needs a rivet of this size.'], now: flag => flag('victory') && ['Another rivet. You have seen the hole that it fell out of.']},
        {x: TOP - 1, z: trackZ(TOP), r: 3.6, say: 'Look at the crack in the rock', who: 'The rock', text: ['The black track in the grass begins here. Warm air comes out of the crack, and it smells of lamp oil.', 'You put your ear to the stone. Very far in, something is going round and round. Then it stops, as if it had noticed you.'], now: flag => stage === 'calm' ? ['A crack in the rock, no wider than a hand. Warm air comes out of it, and the grass in front of it is quite dry. The goats like to lie here.'] : flag('victory') && flag('water_saved') ? ['The stone is cold. You listen for a while. Nothing is going round in there any more.'] : flag('found_cave') && ['The same warm air, the same oil. So this is the other end of his chimney.']},
        {x: 10.4, z: 6, r: 3, say: 'Look at the goats', who: 'The goats', text: ['Three goats. They look at the fire, and then at you, and go on chewing.'], now: () => stage !== 'fire' && ['Three goats. They look at you, and go on chewing.']}],
      keep(o) { o.x = Math.min(TOP, Math.max(GATE + .4, o.x)); const w = o.x < -20 ? 6.6 : o.x < 25 ? 19.5 : 13.6; o.z = Math.min(w, Math.max(-w, o.z)); },
      thin() { S.thin(); few = .5; },
      enter(flag, boss, burning) { base = null; const saved = !!flag('water_saved'); stage = saved ? 'saved' : burning ? 'fire' : 'calm'; burnt.visible = stage === 'fire'; mended.visible = !burnt.visible; const calm = stage === 'calm'; land_.geometry.setAttribute('color', soils[calm ? 0 : 1]); deadOnes.visible = rivet.visible = !calm; healthy.visible = calm; logs_.visible = !calm; this.looks = this.seen.filter(l => !calm || !l.burnt); this.bed = saved ? {x: -5.5, z: 12.6, r: 1.8, say: 'Sleep in the hammock'} : null; },
      woke: 'You wake up in the shade of a banana tree. Somebody has put a wet cloth on your head, and somebody else has poured water over your boots.',
      /** Which fires burn, by number. */
      light(list) { FIRES.forEach((f, i) => { f.lit = list.includes(i); f.k = f.lit ? 1 : 0; f.solid.r = f.lit ? f.r : 0; }); wild = this.heat(); mood(wild); for (const c of crowd) c.out = c.door < 0 || !FIRES[c.door].lit ? 1 : 0; },
      heat() { const n = FIRES.filter(f => f.lit).length; return n ? Math.min(1, .3 + n / 14) : 0; },
      douse(i) { const f = FIRES[i]; f.lit = false; f.solid.r = 0; },
      flare(i) { FIRES[i].flare = 1.6; },
      /** Up to where the flames of the nearest fire stand, for the sound: 0 far away, 1 beside it. */
      near(x, z) { let d = 99; for (const f of FIRES) if (f.lit) d = Math.min(d, Math.hypot(f.x - x, f.z - z)); return Math.max(0, 1 - d / 22); },
      update(t, cam) {
        const dt = Math.min(.1, Math.max(0, t - last)); last = t; const heat = this.heat(); if (Math.abs(heat - wild) > .002) { wild += (heat - wild) * Math.min(1, dt * 1.2); if (Math.abs(heat - wild) < .01) wild = heat; mood(wild); }
        for (const f of FIRES) { f.k += ((f.lit ? 1 : 0) - f.k) * Math.min(1, dt * (f.lit ? 2 : 3.2)); f.flare = Math.max(0, f.flare - dt); }
        flames.forEach((o, i) => { const k = o.f.k < .02 ? 0 : o.f.k * (1 + .5 * Math.min(1, o.f.flare)), s = o.s * k; M.compose(P.set(o.x + .1 * Math.sin(t * 2 + o.p), o.y - .1, o.z), Q.setFromEuler(E.set(.13 * Math.sin(t * 3.1 + o.p), o.p + t * .6, .13 * Math.sin(t * 2.6 + o.p * 2))), V.set(s * (1 + .1 * Math.sin(t * 9 + o.p)), s * (1.05 + .28 * Math.sin(t * 7.3 + o.p * 3)), s)); fire.setMatrixAt(i, M); }); fire.instanceMatrix.needsUpdate = true; fire.visible = wild > .01 || FIRES.some(f => f.k > .02);
        const p = smoke.geometry.attributes.position, g = glows.geometry.attributes.position, e = sparks.geometry.attributes.position;
        FIRES.forEach((f, i) => { const y0 = f.y + (f.house ? 4.6 : 1.6); for (let k = 0; k < PUFFS; k++) { const u = (t * .16 + k / PUFFS + i * .37) % 1; if (f.k < .3 || k / PUFFS > few) p.setXYZ(i * PUFFS + k, 0, -99, 0); else p.setXYZ(i * PUFFS + k, f.x + Math.sin(i * 3 + k * 5) * .8 - u * 5, y0 + u * 13, f.z + Math.cos(i * 5 + k * 3) * .8 + u * 1.5); } g.setXYZ(i, f.x, f.k > .1 ? f.y + (f.house ? 2.2 : 1) : -99, f.z); });
        for (let k = 0; k < 24; k++) { const u = (t * .07 + k / 24) % 1; if (mended.visible && !wild) p.setXYZ(FIRES.length * PUFFS + k, 0, -99, 0); else p.setXYZ(FIRES.length * PUFFS + k, TOP + 3 - u * 14, 11 + u * 30, trackZ(TOP) + Math.sin(k * 4) * (1 + u * 4)); }
        p.needsUpdate = g.needsUpdate = true; glows.material.opacity = .42 + .08 * Math.sin(t * 8) * Math.sin(t * 5.3); sparks.visible = wild > .05;
        if (sparks.visible) { for (let k = 0; k < 90; k++) { const u = (t * .22 + k * .618) % 1; e.setXYZ(k, cam.x - 14 + (k * 7.3 + Math.sin(t + k)) % 28, cam.y - 3 + u * 9, cam.z - 14 + (k * 11.7 + Math.cos(t * .8 + k)) % 28); } e.needsUpdate = true; }
        blaze.intensity = wild * 90 * (.9 + .1 * Math.sin(t * 9) * Math.sin(t * 6.1));
        // while houses burn they run in circles; when there is only the maize left they stand and look at it, and afterwards they stay and talk
        const run = FIRES.some(f => f.lit && f.kind !== 'field') && !mended.visible; panic += ((run ? 1 : 0) - panic) * Math.min(1, dt * 1.5);
        crowd.forEach((c, i) => {
          if (!c.out && !FIRES[c.door].lit) c.out = .01; c.b.root.visible = c.out > 0; if (!c.out) return; c.out = Math.min(1, c.out + dt * .4); if (run) c.a += c.w * dt * 3.4 / c.R; const flip = Math.sin(t * .23 + i * 2) > .93; if (flip && !c.flip) c.w = -c.w; c.flip = flip;
          const a = run ? c.a : i * 1.05 + .3, R = run ? c.R + .5 * Math.sin(t * .9 + i) : 4.4 + (i % 2) * 1.3; let x = Math.cos(a) * R, z = Math.sin(a) * R; if (c.out < 1) { const f = FIRES[c.door]; x = f.x + (x - f.x) * c.out; z = f.z + (z - f.z) * c.out; }
          const vx = x - c.x, vz = z - c.z, far = Math.hypot(vx, vz), step = Math.min(far, dt * (run ? 4.4 : 2)); if (far > 9 || !c.x) { c.x = x; c.z = z; } else if (far > .01) { c.x += vx / far * step; c.z += vz / far * step; }
          const moving = far > .15, want = moving ? Math.atan2(-vx, -vz) : heat && !mended.visible ? -PI / 2 : Math.atan2(c.x, c.z), turn = Math.atan2(Math.sin(want - c.b.root.rotation.y), Math.cos(want - c.b.root.rotation.y)); c.b.root.rotation.y += turn * Math.min(1, dt * 7);
          c.b.root.position.set(c.x, height(c.x, c.z) + (moving ? Math.abs(Math.sin(t * 9 + i)) * .12 : 0), c.z); c.b.root.rotation.z = moving ? .07 * Math.sin(t * 9 + i) : 0; c.b.update(dt, t, cam.x - c.x, cam.z - c.z, run && Math.sin(t * .8 + i * 1.7) > -.2);
        });
        sky.position.set(cam.x, 0, cam.z);
      }};
  }
  return {build, FIRES};
})();
