// Jardim do Rio de Janeiro: one inn, one church, a quay, and more empty houses than there should be.
// 1 unit is 1 metre; the gate to the trail is at +x, the church at -x and the river at +z.
const Town = (() => {
  const T = THREE, PI = Math.PI, {piece, join, box, ball, rod, cone, flora} = Art, {paint, disc} = School;
  const LIME = '#fbf4e4', ROOF = '#b9532f', TILE = '#cf6a3d', WOOD = '#6e4527', IRON = '#26222a', STONE = '#b7aa93', DARK = '#1d1a20';
  /** Tião's cart, with the flour for the school on it, and Corollary in front. It points to -z. */
  const cart = () => { const {piece, box, ball, rod, cone} = Art, M = '#7a6552', D = '#4f4036', W = '#a8683a'; return [
    piece(box(1.5, .12, 2.3), W, [0, .95, .9]), ...[-1, 1].flatMap(s => [piece(box(.08, .5, 2.3), '#8a5230', [s * .72, 1.25, .9]), piece(rod(.05, .05, 2.6, 5), W, [s * .5, .95, -1.4], [Math.PI / 2, 0, 0]), piece(new THREE.TorusGeometry(.62, .07, 5, 18), '#3a2a20', [s * .88, .68, .95], [0, Math.PI / 2, 0]), piece(rod(.12, .12, .16, 8), '#c9a24a', [s * .9, .68, .95], [0, 0, Math.PI / 2]), ...[0, 1, 2].map(i => piece(box(.05, 1.2, .07), W, [s * .88, .68, .95], [i * Math.PI / 3, 0, 0]))]), piece(box(1.5, .5, .08), '#8a5230', [0, 1.25, 2.02]),
    ...[[-.35, 1.3, .3], [.35, 1.3, .35], [-.33, 1.3, 1.15], [.35, 1.28, 1.2], [0, 1.68, .75], [.05, 1.3, 1.75]].map(([x, y, z], i) => piece(ball(.4), i % 2 ? '#f4ecd8' : '#e6dabd', [x, y, z], [0, i, 0], [1, .7, 1.1])),
    piece(ball(.42), M, [0, 1.15, -2.2], [0, 0, 0], [.85, .95, 1.7]), piece(ball(.33), '#9a846e', [0, 1, -2.2], [0, 0, 0], [.85, .8, 1.7]), piece(rod(.15, .24, .75, 7), M, [0, 1.62, -2.95], [-.6, 0, 0]), piece(ball(.2), M, [0, 1.95, -3.2], [0, 0, 0], [.85, .95, 1.1]), piece(rod(.09, .15, .42, 7), M, [0, 1.8, -3.46], [-1.25, 0, 0]), piece(ball(.1, 0), '#d9c8b0', [0, 1.72, -3.65]), ...[-1, 1].flatMap(s => [piece(cone(.055, .42, 5), M, [s * .12, 2.26, -3.1], [.15, 0, -s * .3]), piece(ball(.03, 0), '#15100e', [s * .15, 1.99, -3.34]), ...[-1.65, -2.75].map(z => piece(rod(.09, .06, .9, 6), D, [s * .2, .45, z]))]), piece(box(.05, .6, .12), D, [0, 1.75, -2.8], [-.6, 0, 0]), piece(cone(.06, .6, 5), D, [0, .95, -1.42], [Math.PI - .2, 0, 0]), piece(box(.8, .07, .5), '#c0392b', [0, 1.56, -2.2]), piece(rod(.25, .26, .08, 10), '#c9a24a', [0, 1.55, -2.85], [-.6, 0, 0])]; };
  const EAST = 43.4, WEST = -41, ROW = 15.5, STREET = 5.5, CORNER = 15.5, QUAY = 18.7, JETTY = [6, 29.4];

  function build() {
    const group = new T.Group(), solids = [], r = Art.random(1838), pieces = [], add = (...p) => pieces.push(...p);
    /** Puts pieces made with their front at z = 0, looking along -z, somewhere in the town. */
    const put = (list, x, z, turn = 0, y = 0) => { const g = join(list); g.applyMatrix4(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)); add(piece(g, null)); };
    const from = (x, z, turn, lx, lz) => [x + lx * Math.cos(turn) + lz * Math.sin(turn), z - lx * Math.sin(turn) + lz * Math.cos(turn)];
    const wallOf = (x0, z0, x1, z1, thick = .7) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.1)); for (let i = 0; i <= n; i++) solids.push({x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, r: thick}); };

    // ---------------------------------------------------------------- a golden afternoon
    const sky = new T.Mesh(new T.SphereGeometry(230, 32, 24), new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: false, map: paint(1024, 512, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); [[0, '#2f6fb0'], [.26, '#6aa7cf'], [.42, '#e9cfa0'], [.5, '#ffe2a6'], [.52, '#d9c18c'], [1, '#8f9a62']].forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { // long, flat clouds with light under them
        const x = r(0, w), y = r(120, 205), n = r(.7, 1.6); for (let k = 0; k < 12; k++) { const X = x + r(-90, 90) * n, Y = y + r(-7, 7) * n, R = r(8, 17) * n; for (const o of [-w, 0, w]) { const f = g.createRadialGradient(X + o, Y, 0, X + o, Y, R); f.addColorStop(0, 'rgba(255,240,214,.6)'); f.addColorStop(1, 'rgba(255,224,178,0)'); g.fillStyle = f; g.save(); g.translate(0, Y * .45); g.scale(1, .55); g.fillRect(X + o - R, Y - R, 2 * R, 2 * R); g.restore(); } }
      }
    })})); sky.renderOrder = -3; group.add(sky);
    const far = new T.Group(); group.add(far);
    for (const [x, z, w, h, c, lean] of [[-190, -60, 60, 58, '#87906a', .05], [-180, 40, 40, 36, '#7d8a63', 0], [-80, -190, 90, 50, '#838f68', 0], [70, -195, 80, 62, '#8b946d', 0], [190, -70, 60, 48, '#7e8b64', 0], [205, 40, 24, 74, '#96977a', -.1], [150, 180, 90, 44, '#a3a077', 0], [-40, 215, 110, 54, '#a9a47c', 0], [-160, 160, 70, 40, '#9c9c74', 0]]) { const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({color: c, fog: false})); m.scale.set(w, h, w * .7); m.position.set(x, -4, z); m.rotation.z = lean; far.add(m); }
    group.add(new T.HemisphereLight('#fff0d6', '#b08a5c', 2));
    const sun = new T.DirectionalLight('#ffd08a', 2.3); sun.position.set(50, 34, 42); group.add(sun);
    const back = new T.DirectionalLight('#c9d6ff', .9); back.position.set(-40, 25, -40); group.add(back);

    // ---------------------------------------------------------------- the ground: big river stones, as they came
    const plane = (w, d, map, x, y, z, color = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial(map ? {map} : {color})); m.rotation.x = -PI / 2; m.position.set(x, y, z); group.add(m); return m; };
    const cobbles = (nx, ny) => { const t = stones.clone(); t.needsUpdate = true; t.repeat.set(nx, ny); return t; };
    const stones = paint(512, 512, (g, s) => {
      g.fillStyle = '#c3a878'; g.fillRect(0, 0, s, s); const q = Art.random(7), n = 9, k = s / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5 + q(-.13, .13)) * k, y = (j + .5 + (i % 2) * .5 + q(-.13, .13)) * k, tone = ['#a99c86', '#b8a78c', '#998e7c', '#c4b394', '#a28f76'][Math.floor(q(0, 4.99))], a = Array.from({length: 7}, (_, m) => [Math.cos(m * .898 + q(-.2, .2)) * k * q(.4, .52), Math.sin(m * .898 + q(-.2, .2)) * k * q(.4, .52)]);
        for (const oy of [0, -s]) { g.fillStyle = tone; g.strokeStyle = 'rgba(90,66,40,.55)'; g.lineWidth = 3; g.beginPath(); a.forEach(([u, v], m) => m ? g.lineTo(x + u, y + v + oy) : g.moveTo(x + u, y + v + oy)); g.closePath(); g.fill(); g.stroke(); } }
    }, [1, 1]);
    plane(220, 90, null, -4, -.06, -25.1, '#8b9a4f');
    plane(EAST - WEST + 3, 35.6, cobbles(11, 4.5), (EAST + WEST) / 2, 0, 1.9);
    // a gutter of smooth slabs leads the rain down the street and through the square to the river
    for (let x = EAST; x > -14; x -= 1.7) add(piece(box(1.6, .05, .9), x % 3 < 1.5 ? '#d5c6a6' : '#cbbb9b', [x, .01, 0]));
    for (let z = 1.4; z < QUAY; z += 1.7) add(piece(box(.9, .05, 1.6), '#d0c1a1', [-3.4, .01, z]));
    add(piece(box(EAST - WEST + 60, 2.2, .9), '#a5967c', [0, -1.05, 19.8]), piece(box(EAST - WEST + 60, .25, 1.1), '#cdbd9c', [0, .03, 19.7]));

    // ---------------------------------------------------------------- houses
    const windows = []; // those with somebody behind them, for the night
    const plank = (x, y, w, turn) => piece(box(w, .17, .06), '#8d7b62', [x, y, -.17], [0, 0, turn]);
    const opening = (x, y, w, h, trim, inside) => [piece(box(w + .34, h + .34, .12), trim, [x, y, -.03]), piece(box(w, h, .14), inside, [x, y, -.05])];
    const roof = (w, d, h, high = 1.7) => { const slope = Math.atan2(high, d / 2 + .5), L = Math.hypot(high, d / 2 + .5) + .1, out = [];
      for (const s of [-1, 1]) { const y = h + high / 2 + .06, z = d / 2 + s * (d / 4 + .24); out.push(piece(box(w + .7, .14, L), ROOF, [0, y, z], [s * slope, 0, 0])); for (let i = 0; i <= w / .8; i++) out.push(piece(box(.2, .12, L), i % 3 ? TILE : '#a94726', [-w / 2 + .1 + i * .8, y + .1, z], [s * slope, 0, 0])); }
      return [...out, piece(box(w + .8, .22, .34), '#a94726', [0, h + high + .1, d / 2]), ...[-1, 1].map(s => gable(s * (w / 2 - .08), h, d, high))]; };
    const gable = (x, h, d, high) => { const g = new T.BufferGeometry(), t = .08; g.setAttribute('position', new T.Float32BufferAttribute([[x + t, h, 0], [x + t, h + high, d / 2], [x + t, h, d], [x - t, h, d], [x - t, h + high, d / 2], [x - t, h, 0]].flat(), 3)); return piece(g, LIME); };
    /** One house. The paint of the empty ones is as fresh as their neighbours': they have not been empty for long. */
    function house(x, z, turn, w, {trim, d = 7, h = 3.7, empty = false, floors = 1, door = 0}) {
      const top = h * floors, list = [piece(box(w, top, d), LIME, [0, top / 2, d / 2]), piece(box(w + .08, .75, d + .08), trim, [0, .37, d / 2]), piece(box(w + .14, .2, d + .14), trim, [0, top - .1, d / 2]), ...[-1, 1].map(s => piece(box(.34, top, .1), trim, [s * (w / 2 - .17), top / 2, -.02])), ...roof(w, d, top)];
      const dx = door * w * .3, doorway = [...opening(dx, 1.3, 1.25, 2.6, trim, empty ? DARK : trim), piece(box(1.9, .16, .6), STONE, [dx, .08, -.3])];
      if (empty) doorway.push(piece(box(1.25, 2.6, .07), trim, [dx + .52, 1.3, -.36], [0, 1.15, 0]), plank(dx, 1, 1.9, .3), plank(dx, 1.7, 1.9, -.22)); else doorway.push(piece(box(.05, 2.5, .16), DARK, [dx, 1.3, -.06]), piece(ball(.06, 0), '#e9b949', [dx + .16, 1.2, -.14]));
      list.push(...doorway);
      for (let f = 0; f < floors; f++) for (const wx of w > 10 ? [-.4, -.2, .2, .4] : [-.32, .32]) {
        const X = wx * w, y = f * h + 2; if (f === 0 && Math.abs(X - dx) < 1.5) continue;
        list.push(...opening(X, y, .95, 1.35, trim, empty ? DARK : '#ffdf9e'));
        if (empty) { list.push(piece(box(.5, 1.35, .08), trim, [X - .25, y, -.13])); if (wx > 0) list.push(piece(box(.5, 1.3, .08), trim, [X + .5, y - .16, -.16], [0, 0, -.2])); else list.push(plank(X, y, 1.5, .12)); }
        else windows.push([...from(x, z, turn, X, -.05), y, turn]), list.push(...[-1, 1].map(s => piece(box(.5, 1.35, .08), trim, [X + s * .78, y, -.07])), piece(box(.95, .05, .16), LIME, [X, y, -.06]), piece(box(.05, 1.35, .16), LIME, [X, y, -.06]), piece(box(1.1, .22, .28), WOOD, [X, y - .85, -.2]), ...[-.35, 0, .35].map((o, i) => piece(ball(.15, 0), ['#e2382a', '#ffb52e', '#ff6f91'][(i + f + (wx > 0)) % 3], [X + o, y - .66, -.22])));
      }
      if (empty) { for (let i = 0; i < 6; i++) list.push(piece(cone(.09, r(.4, 1), 4), i % 2 ? '#7d9a45' : '#a7a452', [r(-w / 2, w / 2), .3, -.25 - r(0, .3)], [0, 0, r(-.4, .4)])); list.push(piece(box(1.3, .1, 1.2), '#3a2119', [w * .2, top + 1.06, d * .24], [-Math.atan2(1.7, d / 2 + .5), 0, 0])); }
      put(list, x, z, turn);
      const c = [[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]].map(([a, b]) => from(x, z, turn, a - Math.sign(a) * .5, b ? b - .5 : .45)); c.forEach((p, i) => wallOf(...p, ...c[(i + 1) % 4]));
    }
    const BLUE = '#2c5fa8', GREEN = '#2f7d4d', OCHRE = '#d9952b', ROSE = '#b8455a', RED = '#b43a2a', TEAL = '#2b8a8a', N = PI;
    // the street from the gate
    house(19.7, -STREET, N, 8, {trim: OCHRE, door: -1}); house(28.2, -STREET, N, 8, {trim: BLUE, floors: 1, h: 4}); house(36.7, -STREET, N, 8, {trim: RED, door: 1});
    house(19.7, STREET, 0, 8, {trim: TEAL, door: 1}); house(28.2, STREET, 0, 8, {trim: OCHRE, empty: true}); house(36.7, STREET, 0, 8, {trim: GREEN, door: -1, h: 4});
    // the square and the two lanes beside the church
    house(8.4, -ROW, N, 8, {trim: TEAL, h: 4, door: 1});
    house(-19, -ROW, N, 7.6, {trim: GREEN, empty: true}); house(-27.3, -ROW, N, 7.6, {trim: ROSE, empty: true, door: 1}); house(-35.6, -ROW, N, 7.6, {trim: BLUE, empty: true, door: -1});
    house(-21, ROW, 0, 7.6, {trim: RED, door: 1}); house(-29.3, ROW, 0, 7.6, {trim: OCHRE, empty: true, door: -1}); house(-37.4, ROW, 0, 7, {trim: TEAL});

    // the inn, the only house that is still full
    house(-5.4, -ROW, N, 13.6, {trim: ROSE, floors: 2, h: 3.6, d: 8});
    put([piece(box(13.8, .16, 1.5), WOOD, [0, 3.7, -.75]), ...Array.from({length: 24}, (_, i) => piece(rod(.025, .025, .95, 4), IRON, [-6.6 + i * .574, 4.25, -1.42])), piece(box(13.4, .07, .08), IRON, [0, 4.74, -1.42]), ...[-6.4, -2.2, 2.2, 6.4].map(x => piece(rod(.09, .11, 3.7, 7), WOOD, [x, 1.85, -1.3])), ...[-2.2, 2.2].flatMap(x => [piece(box(.26, .34, .26), '#ffe09a', [x, 2.75, -1.3]), piece(cone(.27, .2, 4), IRON, [x, 3.02, -1.3], [0, PI / 4, 0])]),
      // a table outside, with dice on it
      piece(rod(.62, .62, .07, 10), WOOD, [-7.8, .78, -4.6]), piece(rod(.07, .1, .75, 6), WOOD, [-7.8, .39, -4.6]), piece(box(.12, .12, .12), '#fffdf4', [-7.7, .88, -4.7], [0, .4, 0]), piece(box(.12, .12, .12), '#fffdf4', [-7.95, .88, -4.5], [0, 1, 0]), ...[[-6.8, -4.6], [-8.1, -3.7]].map(([x, z]) => piece(rod(.24, .2, .46, 8), '#8a5a33', [x, .23, z]))], -5.4, -ROW, N);
    { const [x, z] = from(-5.4, -ROW, N, -7.8, -4.6); solids.push({x, z, r: .7}); for (const px of [-6.4, -2.2, 2.2, 6.4]) { const [a, b] = from(-5.4, -ROW, N, px, -1.3); solids.push({x: a, z: b, r: .12}); } }
    const sign = (text, x, y, z, turn, w = 4.6) => { const m = new T.Mesh(new T.PlaneGeometry(w, w * .2), new T.MeshLambertMaterial({map: paint(512, 102, (g, W, H) => { g.fillStyle = '#5a3420'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f3dba6'; g.lineWidth = 5; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#f9e7bd'; g.font = '54px "IM Fell Double Pica", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 3, W - 50); })})); m.position.set(x, y, z); m.rotation.y = turn; group.add(m); };
    sign('Estalagem da Dalva', -5.4, 3.32, -ROW + 1.56, 0);

    // a post at the river wall, that points up the river
    put([piece(rod(.07, .09, 2.5, 6), WOOD, [0, 1.25, 0]), piece(box(1.5, .4, .08), TEAL, [-.55, 2.2, 0]), piece(cone(.29, .4, 4), TEAL, [-1.48, 2.2, 0], [0, 0, PI / 2], [1, 1, .2])], -13.4, 18.3); solids.push({x: -13.4, z: 18.3, r: .2});
    sign('Porto', -13.95, 2.2, 18.24, N, 1.3);

    // ---------------------------------------------------------------- the church
    const G = '#d8a03a';
    put([piece(box(11, 8.4, 13), LIME, [0, 4.2, 6.5]), piece(box(11.1, .9, 13.1), G, [0, .45, 6.5]), ...roof(11, 13, 8.4, 2.6).map(p => ({...p})), piece(box(11.6, 9.4, .7), LIME, [0, 4.7, -.1]), ...[-5.55, 5.55, -2.1, 2.1].map(x => piece(box(.5, 9.4, .2), G, [x, 4.7, -.48])), piece(box(12, .35, 1), G, [0, 9.4, -.1]), piece(box(12, .25, .9), G, [0, 6.1, -.15]),
      piece(rod(2.7, 2.7, .7, 22), LIME, [0, 9.6, -.1], [PI / 2, 0, 0]), piece(new T.TorusGeometry(2.7, .16, 5, 26, PI), G, [0, 9.6, -.45]), ...[-1, 1].map(s => piece(new T.TorusGeometry(1.1, .16, 5, 14, PI), G, [s * 3.7, 9.6, -.45])), ...[-1, 1].map(s => piece(rod(1.1, 1.1, .6, 14), LIME, [s * 3.7, 9.6, -.1], [PI / 2, 0, 0])), piece(box(.18, 1.9, .18), IRON, [0, 13.1, -.1]), piece(box(1.1, .18, .18), IRON, [0, 13.4, -.1]),
      piece(new T.TorusGeometry(.85, .16, 5, 20), G, [0, 8, -.48]), piece(rod(.8, .8, .3, 18), '#5b7fae', [0, 8, -.36], [PI / 2, 0, 0]), piece(box(2.9, 4.3, .2), G, [0, 2.15, -.45]), piece(rod(1.45, 1.45, .2, 18), G, [0, 4.2, -.45], [PI / 2, 0, 0]), piece(box(2.3, 4, .24), '#2f6b46', [0, 2, -.47]), piece(rod(1.15, 1.15, .24, 18), '#2f6b46', [0, 4, -.47], [PI / 2, 0, 0]), piece(box(.07, 4.9, .28), '#1c4430', [0, 2.5, -.48]),
      ...[-3.8, 3.8].flatMap(x => opening(x, 7.4, 1, 1.7, G, '#5b7fae').map(p => ({...p, at: [p.at[0], p.at[1], p.at[2] - .42]}))), ...[0, 1, 2].map(i => piece(box(6 - i * .8, .16, 2.4 - i * .6), '#cdbd9c', [0, .08 + i * .16, -1.5 + i * .3])),
      ...[-1, 1].flatMap(s => [2.6, 6.5, 10.4].flatMap(z => s > 0 && z < 4 ? [] : [piece(box(.14, 3.3, 1.7), G, [s * 5.5, 5, z]), piece(box(.18, 2.9, 1.3), '#5b7fae', [s * 5.52, 5, z]), piece(box(.2, 2.9, .07), LIME, [s * 5.54, 5, z]), ...[4.3, 5.7].map(y => piece(box(.2, .07, 1.3), LIME, [s * 5.54, y, z]))])), ...[-1, 1].map(s => piece(box(.3, .25, 13), G, [s * 5.5, 8.2, 6.5])),
      // the tower with the bell
      piece(box(4, 12.4, 4), LIME, [7.6, 6.2, 2]), piece(box(4.1, .9, 4.1), G, [7.6, .45, 2]), ...[6.1, 9.4, 12.4].map(y => piece(box(4.5, .32, 4.5), G, [7.6, y, 2])), ...[-1, 1].flatMap(s => [-1, 1].map(q => piece(box(.8, 2.9, .8), LIME, [7.6 + s * 1.55, 13.9, 2 + q * 1.55]))), piece(box(4.5, .32, 4.5), G, [7.6, 15.4, 2]), piece(cone(2.9, 2.6, 4), ROOF, [7.6, 16.8, 2], [0, PI / 4, 0]), piece(ball(.24), G, [7.6, 18.3, 2]), piece(cone(.8, 1.2, 10), '#8f7a35', [7.6, 13.9, 2]), piece(ball(.3), '#8f7a35', [7.6, 14.5, 2]), ...opening(7.6, 7.7, .9, 1.7, G, '#5b7fae')], -20.4, 0, -PI / 2);
    { const c = [[-20.7, -5.6], [-20.7, 9.4], [-24.2, 9.4], [-24.8, 5.4], [-33, 5.2], [-33, -5.2]]; c.forEach((p, i) => wallOf(...p, ...c[(i + 1) % c.length], .8)); }
    // eleven crosses with nobody under them
    const crosses = Array.from({length: 11}, (_, i) => [-35.2 - Math.floor(i / 4) * 1.7, -4 + (i % 4) * 2.4 + (i > 7 ? 1.2 : 0)]);
    const cross = (i, lay) => [piece(box(.12, 1.25, .16), '#8a6238', [0, .62, 0], [0, r(-.2, .2), 0]), piece(box(.12, .14, .75), '#8a6238', [0, .88, 0]), ...(lay ? [] : [piece(ball(.1, 0), ['#fff6dc', '#ffb52e', '#e2382a'][i % 3], [.1, .9, 0], [0, 0, 0], [.7, 1, 1.3])])];
    crosses.forEach(([x, z], i) => { solids.push({x, z, r: .3}); add(piece(ball(.34, 0), '#a98a5c', [x + .3, .02, z], [0, 0, 0], [1.2, .3, .8])); if (i) put(cross(i), x, z); });
    // the first is Bento's: it lies in the grass once he has been freed
    const bento = new T.Mesh(join(cross(0)), new T.MeshLambertMaterial({vertexColors: true})), [bx, bz] = crosses[0]; group.add(bento); const enter = flag => { const down = flag('knows_vampires'); bento.position.set(bx, down ? .08 : 0, bz); bento.rotation.z = down ? 1.5 : 0; };

    // ---------------------------------------------------------------- the square
    put([piece(rod(2.1, 2.2, .7, 8), '#cdbd9c', [0, .35, 0]), piece(rod(1.8, 1.8, .06, 8), '#5fa7ae', [0, .7, 0]), piece(box(.95, 2.7, .95), LIME, [0, 1.5, 0]), piece(box(1.25, .22, 1.25), '#cdbd9c', [0, 2.9, 0]), piece(cone(.75, .8, 4), '#cdbd9c', [0, 3.4, 0], [0, PI / 4, 0]), piece(ball(.2), '#cdbd9c', [0, 3.9, 0]), ...[0, 1, 2, 3].map(i => piece(rod(.05, .07, .5, 6), '#8f7a35', [Math.cos(i * PI / 2) * .66, 1.6, Math.sin(i * PI / 2) * .66], [Math.sin(i * PI / 2) * 1.4, 0, -Math.cos(i * PI / 2) * 1.4])), piece(rod(.3, .24, .45, 9), WOOD, [1.6, .95, 1.1])], 2.4, 0); solids.push({x: 2.4, z: 0, r: 2.2});
    // an ipê in full flower, and the flowers it has dropped
    const ipe = [-9, 7.4]; put([piece(rod(.26, .5, 3.6, 8), '#6f4a36', [0, 1.8, 0]), ...[0, 1, 2, 3, 4].map(i => piece(rod(.09, .18, 2.6, 5), '#6f4a36', [Math.cos(i * 1.256) * .95, 4.2, Math.sin(i * 1.256) * .95], [Math.sin(i * 1.256) * .8, 0, -Math.cos(i * 1.256) * .8])),
      ...Array.from({length: 26}, (_, i) => { const a = i * 2.4, d = Math.sqrt(i / 26) * 3.3; return piece(ball(r(.75, 1.25), 1), ['#ffc91f', '#ffd84a', '#f2ad12', '#ffe27a'][i % 4], [Math.cos(a) * d, 6.1 - d * d * .1 + r(-.3, .5), Math.sin(a) * d], [i, i, 0], [1, .7, 1]); }), ...Array.from({length: 90}, () => { const a = r(0, 2 * PI), d = Math.sqrt(r()) * 4.6; return piece(box(.14, .02, .14), r() < .5 ? '#ffd02e' : '#ffe27a', [Math.cos(a) * d, .035, Math.sin(a) * d], [0, r(0, 3), 0]); })], ...ipe); solids.push({x: ipe[0], z: ipe[1], r: .6});
    // stalls: fruit, and fish from upstream only
    const stall = (x, z, turn, a, goods) => { put([...[-1.5, 1.5].flatMap(s => [-.7, .8].map(q => piece(rod(.045, .045, 2.4, 5), WOOD, [s, 1.2, q]))), ...Array.from({length: 7}, (_, i) => piece(box(.5, .05, 2), i % 2 ? '#fff6e2' : a, [-1.5 + i * .5, 2.5, .05], [-.16, 0, 0])), piece(box(3.2, .1, 1.1), '#9a6a3c', [0, .92, -.1]), piece(box(3.1, .85, .08), '#80552e', [0, .45, -.55]), ...goods], x, z, turn); for (const o of [-1.1, 0, 1.1]) { const [X, Z] = from(x, z, turn, o, 0); solids.push({x: X, z: Z, r: .75}); } };
    stall(10.6, 10.4, -.5, '#e2382a', [-1.1, -.4, .3, 1].flatMap((x, i) => [piece(rod(.32, .26, .2, 9), '#b98a4e', [x, 1.06, -.15]), ...[0, 1, 2, 3].map(k => piece(ball(.12, 0), ['#ff9a2e', '#3a1f4a', '#e8412e', '#ffd24a'][i], [x + Math.cos(k * 1.6) * .13, 1.2, -.15 + Math.sin(k * 1.6) * .13]))]));
    stall(-13.6, 13.2, .35, '#2c5fa8', [-1, -.2, .7].map((x, i) => piece(ball(.2, 0), '#9db7bf', [x, 1.03, -.1], [0, .5 + i * .2, 0], [1.9, .35, .6])));
    // paper flags across the street, left from the last feast
    for (const [x, z0, z1] of [[24, -5, 5], [32.4, -5, 5]]) for (let i = 0; i < 15; i++) { const k = i / 14, y = 3.75 - Math.sin(k * PI) * .55; add(piece(cone(.2, .4, 3), ['#e2382a', '#ffc91f', '#2c5fa8', '#2f7d4d', '#ff6f91'][i % 5], [x, y, z0 + (z1 - z0) * k], [PI, 0, 0], [.12, 1, 1])); if (i) add(piece(box(.02, .02, .74), IRON, [x, y + .2, z0 + (z1 - z0) * (k - 1 / 28)])); }
    // garden walls close the gaps, with banana leaves behind them
    const wall = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); add(piece(box(L, 2.1, .4), LIME, [(x0 + x1) / 2, 1.05, (z0 + z1) / 2], [0, a, 0]), piece(box(L + .1, .16, .7), ROOF, [(x0 + x1) / 2, 2.15, (z0 + z1) / 2], [0, a, 0])); wallOf(x0, z0, x1, z1, .55); };
    wall(12.4, -ROW, CORNER + .3, -ROW); wall(CORNER, -ROW, CORNER, -12.4); wall(CORNER, 12.4, CORNER, 19); wall(-15.1, -ROW, -12.3, -ROW); wall(1.4, -ROW, 4.4, -ROW); wall(WEST - .4, -ROW, WEST - .4, ROW); wall(40.7, -STREET, EAST + .4, -STREET); wall(40.7, STREET, EAST + .4, STREET); wall(-17.2, ROW, -17.2, 19); 
    // the gate to the trail
    put([...[-1, 1].flatMap(s => [piece(box(1.2, 4.6, 1.2), LIME, [s * 3.4, 2.3, 0]), piece(box(1.3, .8, 1.3), OCHRE, [s * 3.4, .4, 0]), piece(box(1.6, .28, 1.6), OCHRE, [s * 3.4, 4.7, 0]), piece(cone(.75, .9, 4), ROOF, [s * 3.4, 5.25, 0], [0, PI / 4, 0]), piece(box(1.6, 2.4, .5), LIME, [s * 4.7, 1.2, 0])]), piece(box(5.8, .3, .3), WOOD, [0, 4.1, 0])], EAST + .2, 0, -PI / 2); wallOf(EAST + .2, 2.9, EAST + .2, 5.4); wallOf(EAST + .2, -2.9, EAST + .2, -5.4);

    // steps down to the river landing, between two posts with lamps
    const steps = [12.3, 18.9]; for (let i = 0; i < 6; i++) add(piece(box(3, .3, .5), i % 2 ? '#b8a98a' : '#a5967c', [steps[0], -.06 - i * .19, steps[1] + .1 + i * .42])); for (const s of [-1.9, 1.9]) { add(piece(rod(.07, .1, 2.6, 6), WOOD, [steps[0] + s, 1.3, steps[1] - .5]), piece(box(.26, .34, .26), '#ffe09a', [steps[0] + s, 2.75, steps[1] - .5]), piece(cone(.27, .2, 4), IRON, [steps[0] + s, 3.02, steps[1] - .5], [0, PI / 4, 0])); solids.push({x: steps[0] + s, z: steps[1] - .5, r: .16}); }
    sign('Porto da Zefa', steps[0], 2.1, steps[1] - .5, PI, 3.4); add(piece(box(3.5, .76, .06), '#5a3420', [steps[0], 2.1, steps[1] - .45]));

    // ---------------------------------------------------------------- the river, and what is on the other side of it
    const wave = paint(256, 256, (g, s) => { g.fillStyle = '#4e8480'; g.fillRect(0, 0, s, s); const q = Art.random(3); for (let i = 0; i < 90; i++) { const x = q(0, s), y = q(0, s), l = q(20, 70); g.strokeStyle = ['rgba(255,222,150,.6)', 'rgba(34,74,76,.4)', 'rgba(140,184,170,.5)'][i % 3]; g.lineWidth = q(1.5, 4); for (const o of [0, -s]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + l / 2 + o, y - 5, x + l + o, y); g.stroke(); } } }, [22, 6]);
    const water = plane(420, 60, wave, 0, -1.05, 50);
    const [jx, jz] = JETTY; for (let z = 19.6; z < jz + .8; z += .62) add(piece(box(3.2, .12, .54), z % 1.3 < .6 ? '#8a6238' : '#7a5530', [jx, .02, z])); for (const s of [-1.6, 1.6]) for (const z of [21, 25, 29.5]) add(piece(rod(.13, .15, 2.7, 7), WOOD, [jx + s, -.3, z]));
    put([piece(box(3.6, .5, 8), '#80552e', [0, .1, 0]), piece(box(3.8, .16, 8.2), '#a8743f', [0, .4, 0]), ...[-1.8, 1.8].flatMap(x => [piece(box(.09, .09, 7.6), WOOD, [x, 1.3, 0]), ...[-3.6, -1.2, 1.2, 3.6].map(z => piece(rod(.05, .05, .95, 5), WOOD, [x, .85, z]))]), piece(rod(.03, .03, 4.4, 4), '#e8d6ad', [-1.9, .6, -4.2], [0, 0, 1.2]), piece(rod(.03, .03, 3.4, 4), '#e8d6ad', [-2.3, .5, 2.6], [0, 0, 1.3]), piece(box(.8, .5, .04), '#fff6dc', [-1.86, 1.1, -1.8], [0, PI / 2, 0])], jx + 4.4, 26.4, .03, -1.15);
    put([piece(ball(1), '#6e4527', [0, 0, 0], [0, 0, 0], [.55, .35, 2.7]), piece(ball(.9), '#2c1b10', [0, .2, 0], [0, 0, 0], [.42, .2, 2.5])], -8, 22.4, 1.35, -.95);
    const bank = new T.Mesh(new T.PlaneGeometry(420, 120, 40, 12), new T.MeshLambertMaterial({color: '#8e9c52', flatShading: true})); bank.geometry.rotateX(-PI / 2); { const p = bank.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 60; p.setY(i, Math.min(1, z / 10) * 1.6 - 2 + Math.max(0, z - 14) * .2 + (z > 5 ? Math.sin(p.getX(i) * .05) * 1.2 : 0)); } bank.geometry.computeVertexNormals(); } bank.position.z = 134; group.add(bank);
    const rise = (x, z) => 1.6 - 2 + Math.max(0, z - 88) * .2 + Math.sin(x * .05) * 1.2, leafy = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color(), plants = [];
    const many = (geo, spots) => { const m = new T.InstancedMesh(geo, leafy, spots.length); spots.forEach((s, i) => { M.compose(new T.Vector3(s[0], s[3] || -.1, s[1]), Q.setFromEuler(new T.Euler(0, i * 1.7, 0)), new T.Vector3(s[2], s[2], s[2])); m.setMatrixAt(i, M); m.setColorAt(i, C.setHSL(.14, .35, r(.74, .95))); }); m.frustumCulled = false; group.add(m); plants.push(m); return m; };
    const rows = []; for (let x = -90; x <= 110; x += 6) for (let z = 92; z <= 128; z += 3) if (Math.hypot(x - 34, (z - 110) * 1.2) > 24) rows.push([x + r(-.3, .3), z, 1, rise(x, z)]);
    many(join([piece(ball(1.25, 1), '#2f6b3a', [0, .9, 0], [0, 0, 0], [1, .9, 1.1]), piece(ball(.2, 0), '#b43a2a', [.8, 1.2, -.8]), piece(ball(.2, 0), '#b43a2a', [-.6, 1.5, -.8])]), rows);
    put([piece(box(26, 2, 12), '#cdbd9c', [0, 1, 6]), piece(box(24, 6, 10), LIME, [0, 5, 6]), ...roof(24, 10, 8, 2.6), ...[-10, -7, -4, 4, 7, 10].flatMap(x => opening(x, 5, 1.3, 2.4, BLUE, BLUE)), ...opening(0, 4.2, 2, 4, BLUE, '#173a6b'), ...Array.from({length: 9}, (_, i) => piece(rod(.2, .24, 5.6, 7), LIME, [-11.2 + i * 2.8, 4.8, -1.7])), piece(box(25, .5, 3), ROOF, [0, 8, -1], [-.2, 0, 0])], 34, 104, 0, rise(34, 104) - 1);
    put([piece(box(34, 2.4, 4), '#a58d6a', [0, 1.2, 2]), piece(box(35, .25, 5.4), '#7a5a3a', [0, 2.7, 2], [.12, 0, 0]), ...Array.from({length: 9}, (_, i) => piece(box(.9, 1.7, .1), DARK, [-15 + i * 3.7, .85, -.03]))], 78, 100, .1, rise(78, 100));

    // ---------------------------------------------------------------- green all around
    const ring = (n, near, wide, a, b) => { const out = []; while (out.length < n) { const x = r(-85, 85), z = r(-near - wide, 14), out_ = Math.max(-z - near, x < WEST - 4 ? WEST - 4 - x : 0, x > EAST + 5 ? x - EAST - 5 : 0); if (out_ < 1 || (x > EAST && Math.abs(z) < 7)) continue; out.push([x, z, r(a, b)]); } return out; };
    many(flora.jatoba(0), ring(60, 26, 28, .9, 1.6)); many(flora.jatoba(1), ring(50, 26, 28, .9, 1.6)); many(flora.palm, ring(46, 24, 20, .9, 1.5)); many(flora.banana, [[13.9, -17.6, 1.1], [2.8, -17.6, 1.2], [-13.6, -17.4, 1.2], [17.4, 15.4, 1.2], [19.8, 16.4, 1.4], [-43.2, -10, 1.3], [-43, -2, 1.1], [-43.4, 6, 1.3], [-43, 11, 1.1], ...ring(14, 25, 6, 1, 1.7)]);
    put(cart(), 37.2, 4.3, -PI / 2); for (const x of [35.4, 36.7, 38, 39.2]) solids.push({x, z: 4.3, r: .75});
    const flags = new T.Mesh(join(pieces), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})); group.add(flags);
    sign('Jardim do Rio de Janeiro', EAST - .05, 4.12, 0, -PI / 2, 5);

    // petals fall from the ipê, and swallows turn over the square
    const n = 46, fp = new Float32Array(n * 3), base = Array.from({length: n}, () => [r(-3.4, 3.4), r(0, 1), r(-3.4, 3.4), r(0, 9)]), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    const petals = new T.Points(fg, new T.PointsMaterial({color: '#ffd02e', size: .13, transparent: true})); petals.frustumCulled = false; group.add(petals);
    const swift = join([piece(cone(.09, .5, 4), '#2a2633', [0, 0, 0], [PI / 2, 0, 0]), ...[-1, 1].map(s => piece(cone(.12, .75, 3), '#2a2633', [s * .34, 0, .05], [0, 0, s * 1.45], [1, 1, .3]))]), birds = Array.from({length: 7}, (_, i) => { const m = new T.Mesh(swift, new T.MeshLambertMaterial({vertexColors: true})); group.add(m); return [m, r(0, 6), r(9, 22), r(11, 17), r(.35, .6)]; });

    const awake = new T.Group(); awake.visible = false; group.add(awake); { const p = []; for (const [x, z, y, turn] of windows) { p.push(piece(box(.95, 1.35, .15), '#ffcf7a', [x, y, z], [0, turn, 0])); }
      awake.add(new T.Mesh(join(p), new T.MeshBasicMaterial({vertexColors: true, map: null}))); const shine = (x, y, z, s) => { const m = new T.Sprite(new T.SpriteMaterial({map: Art.dotTex, color: '#ffb457', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending})); m.position.set(x, y, z); m.scale.setScalar(s); awake.add(m); };
      for (const [x, z, y, turn] of windows) shine(x - Math.sin(turn) * .5, y, z - Math.cos(turn) * .5, 3); for (const s of [-1.9, 1.9]) shine(steps[0] + s, 2.75, steps[1] - .5, 2.6); for (const o of [-2.2, 2.2]) shine(-5.4 + o, 2.75, -ROW + 1.3, 3); const warm = new T.PointLight('#ffb060', 30, 26, 1.5); warm.position.set(-5.4, 3.4, -ROW + 4); awake.add(warm); }
    return {group, sky, nights: on => { awake.visible = on; for (const [m] of birds) m.visible = !on; petals.visible = !on; }, enter, name: 'Jardim do Rio de Janeiro', fog: new T.Fog('#ecd9ae', 60, 230), music: 'town', solids, ground: () => 0,
      doors: [{to: 'port', x: -15.2, z: 17.8, r: 2.4, say: 'Along the bank to the river port', shut: 'The quay is roped off: they are unloading a piano. Come back when you have settled in at the school.'}, {to: 'school', by: 'cart', x: 37.2, z: 2.9, r: 2.8, say: "Ride to the school on Tião's cart", shut: 'Tião: “They open that gate only for somebody who has beaten a creature. Win against one, just in there behind the first trees, and then I will take you every day.”'}, {to: 'trail', x: EAST - .8, z: 0, r: 4, say: 'Back to the trail'}, {to: 'river', x: steps[0], z: 18.4, r: 2.6, say: 'Down to the river landing'}, {to: 'valley', x: jx, z: 28.2, r: 2.4, say: 'Take the ferry to the Coffee Valley', flag: 'returned'}], entry: {'': [EAST - 5, 0, PI / 2], river: [steps[0], 16.4, 0], port: [-10.8, 16.4, 0], inn: [-5.4, -9.6, PI], cart: [35.8, 1.4, PI / 2], valley: [jx, 25.6, 0]},
      bed: {x: -5.4, z: -14.9, r: 2.4},
      looks: [
        {x: -27.3, z: -14.6, r: 2.6, say: 'Look into the empty house', who: 'The empty house', text: ['The table is laid for four. There is dust on the plates.']},
        {x: -19, z: -14.6, r: 2.2, say: 'Look through the green door', who: 'The house with the green door', text: ['A wooden horse stands beside a small bed. Somebody has put its saddle on, ready to leave.'], now: flag => flag('supply_cut') && ['The wooden horse is gone, and so is the dust. Two people behind the house are making horse noises.']},
        {x: -35.6, z: -14.6, r: 2.6, say: 'Look at the door', who: 'The empty house', text: ['A number is chalked on the wood: 9. Under it, in smaller letters, are nine names. Somebody comes back to keep them readable.']},
        {x: -29.3, z: 14.6, r: 2.6, say: 'Look into the empty house', who: 'The empty house', text: ['Nets hang from the ceiling, half mended. The needle is still in one of them.'], now: flag => flag('knows_vampires') && ['The needle is gone, and so are the best of the nets. On the table is a note: "With Luzia. Safe. Bento."']},
        {x: 28.2, z: 4.6, r: 2.4, say: 'Look into the empty house', who: 'The empty house', text: ['There are cart tracks in the yard behind, deep ones. They went in light and came out heavy.']},
        {x: -36.6, z: 0, r: 3.6, say: 'Look at the crosses', who: 'Behind the church', text: ['Eleven new crosses, and no graves under them.', 'Beside them the grass is cut for many more. Nobody would tell Father Inácio those names. He has left the room anyway.'], now: flag => flag('knows_vampires') && ['Ten crosses. The eleventh lies in the grass, with a mended net hung over it.', 'The grass is still cut for many more. Father Inácio has started to write the names that Luzia sends him.']},
        {x: jx, z: 28.6, r: 2, say: 'Look at the ferry', who: 'The ferry', text: ['It is tied with two ropes. A note hangs on the rail: "Not until she has gone. Zefa."', 'Something very long turns over, out in the middle of the river, and the water closes again.'], now: flag => flag('passage') && ['One rope is enough now. The note is gone, and there is a timetable in its place: "When there are three of you, or when I feel like it. Zefa."']},
        {x: jx, z: 21.4, r: 2.4, say: 'Look across the river', who: 'Across the river', text: ['Coffee grows in straight rows up to the edge of the forest. The people who pick it are enslaved: they are not paid, and they may not leave.', 'From here you can see the great house very well, and the quarters hardly at all. That is how it was built.'], now: flag => flag('deals_broken') && ['Coffee grows in straight rows up to the edge of the forest. In one of the rows somebody has planted beans, and in another somebody has put up a swing.']}],
      places: () => ({benedita: [-3.4, 5.2, 0, 0], tomas: [23.4, 3.6, 30, 0], dalva: [-1.1, -13.2, 0, 0], raimundo: [3.6, -10.2, 0, 0], inacio: [-17.6, 3.4, 0, 1], quiteria: [9.4, 8.2, 0, 0], nico: [-15.6, -11.6, -10, 0], jacira: [39.4, -3.2, 36, 0], caetano: [35.4, -3.5, 36, 0], tiao: [32.6, 3.3, 34, 0]}),
      keep(o) { o.x = Math.min(EAST, Math.max(WEST, o.x)); const street = o.x > CORNER, jetty = Math.abs(o.x - jx) < 1.35; if (o.z > QUAY && !jetty && Math.abs(o.x - jx) < 1.9 && o.z > QUAY + .5) o.x = jx + Math.sign(o.x - jx) * 1.34; o.z = Math.min(street ? STREET - .3 : Math.abs(o.x - jx) < 1.35 ? jz : QUAY, Math.max(street ? -STREET + .3 : -ROW + .2, o.z)); },
      thin() { for (const m of plants) m.count = Math.ceil(m.count * .5); },
      update(t, cam) {
        wave.offset.x = t * .012; wave.offset.y = Math.sin(t * .3) * .01;
        for (let i = 0; i < n; i++) { const b = base[i], k = (t * .11 + b[1]) % 1; fp[i * 3] = ipe[0] + b[0] + Math.sin(t + b[3]) * .5; fp[i * 3 + 1] = 5.6 * (1 - k); fp[i * 3 + 2] = ipe[1] + b[2] + Math.cos(t * .8 + b[3]) * .5; } fg.attributes.position.needsUpdate = true;
        for (const [m, a, d, y, s] of birds) { const k = a + t * s, w = d + Math.sin(k * 2.3) * 4; m.position.set(Math.cos(k) * w, y + Math.sin(k * 3) * 1.5, Math.sin(k) * w); m.rotation.set(0, -k + PI, Math.sin(k * 2) * .4); }
        sky.position.set(cam.x, 0, cam.z); far.position.set(cam.x * .85, 0, cam.z * .85);
      }};
  }
  return {build, cart};
})();
