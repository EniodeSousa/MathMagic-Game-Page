// Rio's Math School of Magic: six lecture halls around a tiled courtyard, open to the sky, and the people who work there.
// 1 unit is 1 metre; the gate to the trail is at -x and the main building at +x.
const School = (() => {
  const T = THREE, PI = Math.PI, {piece, join, box, ball, rod, cone} = Art;
  const FAR = 36, HALL = 12.4, ARENA = 10; // from the fountain to a hall, its wall, and the circle where creatures are called
  const ORDER = ['analysis', 'algebra', 'statistics', 'geometry', 'probability', 'combinatorics'];
  const WHITE = '#fbf6ea', BLUE = '#1f41b4', ROOF = '#cf5b38', IRON = '#1c2a3e', STONE = '#d9ccb0', GOLD = '#f2c21a';

  const angle = i => PI / 6 + i * PI / 3;
  /** From a hall's own floor (z points away from the fountain) to the world. */
  const at = (a, x, z, far = FAR) => [Math.cos(a) * (far + z) + Math.sin(a) * x, Math.sin(a) * (far + z) - Math.cos(a) * x];
  const facing = a => PI / 2 - a;
  /** Looks from one place to another; bodies look along -z. */
  const look = (x, z, tx = 0, tz = 0) => Math.atan2(x - tx, z - tz);

  // ---------------------------------------------------------------- painted surfaces
  function paint(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  }
  const line = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); g.stroke(); };
  const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); fill ? g.fill() : g.stroke(); };
  const wheel = (n, r, x, y, turn = -PI / 2) => Array.from({length: n}, (_, i) => [x + r * Math.cos(turn + i * 2 * PI / n), y + r * Math.sin(turn + i * 2 * PI / n)]);

  function azulejo(g, s) {
    g.fillStyle = '#fbfcff'; g.fillRect(0, 0, s, s); g.strokeStyle = '#c5d3f5'; g.lineWidth = s / 40; g.strokeRect(0, 0, s, s);
    g.strokeStyle = g.fillStyle = BLUE; g.lineWidth = s / 14;
    for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) disc(g, x, y, s * .3);
    for (let i = 0; i < 4; i++) { g.save(); g.translate(s / 2, s / 2); g.rotate(i * PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * .13, -s * .2, 0, -s * .4); g.quadraticCurveTo(-s * .13, -s * .2, 0, 0); g.fill(); g.restore(); }
    g.fillStyle = GOLD; disc(g, s / 2, s / 2, s * .06, true);
  }

  /** What the tiles of each hall show. The drawing is 640 by 260 around (0, 0). */
  const MURAL = {
    algebra(g) { // the symmetries of a hexagon, and its group as a graph
      const a = wheel(6, 100, -150, 0), b = wheel(6, 55, 150, 0), c = wheel(6, 105, 150, 0); line(g, a, true); g.setLineDash([9, 8]); for (let i = 0; i < 6; i++) line(g, [wheel(12, 118, -150, 0)[i], wheel(12, 118, -150, 0)[i + 6]]); g.setLineDash([]);
      line(g, b, true); line(g, c, true); b.forEach((p, i) => line(g, [p, c[i]])); for (const p of [...a, ...b, ...c]) disc(g, ...p, 9, true);
    },
    analysis(g) { // a curve, a tangent, and the area below
      const f = x => 60 - 95 * Math.exp(-((x + 90) ** 2) / 9000) - 60 * Math.exp(-((x - 130) ** 2) / 6000);
      g.globalAlpha = .35; for (let x = -190; x < 60; x += 25) g.fillRect(x + 2, f(x + 12), 21, 100 - f(x + 12)); g.globalAlpha = 1;
      line(g, [[-290, 100], [290, 100]]); line(g, [[-270, 118], [-270, -112]]); line(g, Array.from({length: 110}, (_, i) => [-265 + i * 5, f(-265 + i * 5)]));
      const x = 70, d = (f(x + 1) - f(x - 1)) / 2; line(g, [[x - 85, f(x) - 85 * d], [x + 120, f(x) + 120 * d]]); disc(g, x, f(x), 9, true);
    },
    geometry(g) { // nine-point circle
      const P = [[-190, 105], [150, 105], [-60, -112]]; line(g, P, true); const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M = [mid(P[0], P[1]), mid(P[1], P[2]), mid(P[2], P[0])];
      const circ = ([a, b], [c, d], [e, f]) => { const k = 2 * (a * (d - f) + c * (f - b) + e * (b - d)), x = ((a * a + b * b) * (d - f) + (c * c + d * d) * (f - b) + (e * e + f * f) * (b - d)) / k, y = ((a * a + b * b) * (e - c) + (c * c + d * d) * (a - e) + (e * e + f * f) * (c - a)) / k; return [x, y, Math.hypot(a - x, b - y)]; };
      const foot = (p, a, b) => { const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
      const H = [foot(P[0], P[1], P[2]), foot(P[1], P[2], P[0]), foot(P[2], P[0], P[1])]; disc(g, ...circ(...M)); P.forEach((p, i) => line(g, [p, H[i]])); for (const p of [...M, ...H]) disc(g, ...p, 8, true);
      disc(g, 235, 0, 52); g.beginPath(); g.ellipse(235, 0, 52, 17, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(235, 0, 19, 52, 0, 0, 7); g.stroke();
    },
    probability(g) { // three walks from the same place, and two dice
      line(g, [[-290, 0], [110, 0]]); for (const [seed, a] of [[3, 1], [8, .6], [21, .35]]) { const r = Art.random(seed); let y = 0; const p = [[-290, 0]]; for (let i = 1; i <= 25; i++) { y = Math.max(-108, Math.min(108, y + (r() < .5 ? -18 : 18))); p.push([-290 + i * 16, y]); } g.globalAlpha = a; line(g, p); } g.globalAlpha = 1;
      for (const [x, y, t, n] of [[180, -45, .2, 5], [240, 55, -.3, 6]]) { g.save(); g.translate(x, y); g.rotate(t); g.strokeRect(-38, -38, 76, 76); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1], ...(n === 5 ? [[0, 0]] : [[-1, 0], [1, 0]])]) disc(g, a * 19, b * 21, 7, true); g.restore(); }
    },
    combinatorics(g) { // the Petersen graph, and Pascal's triangle by parity
      const o = wheel(5, 112, -150, 10), i = wheel(5, 55, -150, 10); line(g, o, true); i.forEach((p, k) => { line(g, [p, i[(k + 2) % 5]]); line(g, [p, o[k]]); }); for (const p of [...o, ...i]) disc(g, ...p, 10, true);
      for (let n = 0; n < 16; n++) for (let k = 0; k <= n; k++) if ((k & (n - k)) === 0) { const x = 150 + (k - n / 2) * 15, y = -112 + n * 14.500; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 13); g.lineTo(x - 8, y + 13); g.fill(); }
    },
    statistics(g) { // a sample, the bell it came from, and a line through a cloud
      const f = x => 100 - 190 * Math.exp(-((x + 150) ** 2) / 4200); g.globalAlpha = .35; [.12, .3, .62, .9, 1.02, .85, .66, .33, .1].forEach((h, i) => g.fillRect(-150 - 117 + i * 26 + 2, 100 - h * 180, 22, h * 180)); g.globalAlpha = 1;
      line(g, [[-290, 100], [-10, 100]]); line(g, Array.from({length: 57}, (_, i) => [-290 + i * 5, f(-290 + i * 5)]));
      line(g, [[40, 100], [290, 100]]); line(g, [[40, 100], [40, -110]]); line(g, [[50, 80], [285, -85]]); const r = Art.random(5); for (let i = 0; i < 17; i++) { const x = 60 + i * 13; disc(g, x, 80 - (x - 50) * .7 + r(-34, 34), 6, true); }
    }};

  function mural(field, name) {
    return paint(768, 352, (g, w, h) => {
      for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) { g.fillStyle = (x + y) / 32 % 2 ? '#f7f9ff' : '#eef3ff'; g.fillRect(x, y, 31, 31); }
      g.strokeStyle = g.fillStyle = BLUE; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 12; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
      g.font = '40px "IM Fell Double Pica", Georgia, serif'; g.textAlign = 'center'; g.fillText(name, w / 2, 68);
      g.save(); g.translate(w / 2, 208); g.scale(.98, .92); g.lineWidth = 5; MURAL[field](g); g.restore();
    });
  }
  /** Inlaid stone: a star that is different in every hall. */
  const inlay = (field, i) => paint(512, 512, (g, s) => {
    const c = Art.SCHOOL[field], n = [12, 6, 10, 8, 7, 5][i], k = [5, 2, 3, 3, 2, 2][i];
    g.fillStyle = '#efe5cd'; g.fillRect(0, 0, s, s); g.translate(s / 2, s / 2);
    g.fillStyle = c; disc(g, 0, 0, 250, true); g.fillStyle = '#efe5cd'; disc(g, 0, 0, 226, true); g.fillStyle = '#26345f'; disc(g, 0, 0, 216, true); g.fillStyle = '#f6eeda'; disc(g, 0, 0, 206, true);
    const p = wheel(n, 200, 0, 0); g.strokeStyle = c; g.lineWidth = 11; g.lineJoin = 'round'; for (let j = 0; j < n; j++) line(g, [p[j], p[(j + k) % n]]);
    g.fillStyle = '#26345f'; disc(g, 0, 0, 40, true); g.fillStyle = c; disc(g, 0, 0, 28, true);
  });

  // ---------------------------------------------------------------- the place
  function build(halls) {
    const group = new T.Group(), solids = [], r = Art.random(1833), stone = [], add = (...p) => stone.push(...p);
    /** Puts pieces that were made facing the fountain (z away from it) at an angle around it. */
    const around = (a, far, pieces) => { const f = facing(a), m = new T.Matrix4().makeRotationY(f).setPosition(Math.cos(a) * far, 0, Math.sin(a) * far), g = join(pieces); g.applyMatrix4(m); add(piece(g, null)); };
    const wallOf = (a, x0, x1, z, far, thick = .8) => { for (let x = x0; x <= x1 + .01; x += 1.2) { const [X, Z] = at(a, x, z, far); solids.push({x: X, z: Z, r: thick}); } };

    // a bright morning, with the Corcovado behind the clock tower
    const sky = new T.Mesh(new T.SphereGeometry(230, 32, 24), new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: false, map: paint(1024, 512, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); [[0, '#1c62c4'], [.3, '#4d9be6'], [.45, '#a6d8f2'], [.505, '#fff1d2'], [.52, '#bfe0d2'], [1, '#6fae95']].forEach(([a, c]) => s.addColorStop(a, c)); g.fillStyle = s; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 13; i++) { const x = r(0, w), y = r(120, 215), n = r(.6, 1.5); for (let k = 0; k < 16; k++) { const X = x + r(-60, 60) * n, Y = y - Math.abs(r(-1, 1)) * 16 * n * (1 - Math.abs(X - x) / (70 * n)), R = r(9, 20) * n; for (const o of [-w, 0, w]) { const f = g.createRadialGradient(X + o, Y, 0, X + o, Y, R); f.addColorStop(0, 'rgba(255,255,255,.75)'); f.addColorStop(.6, 'rgba(255,252,246,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(X + o - R, Y - R, 2 * R, 2 * R); } } }
    })})); sky.renderOrder = -3; group.add(sky);
    const far = new T.Group(); group.add(far);
    for (const [x, z, w, h, c, lean] of [[190, -50, 42, 74, '#5b9aa0', .06], [170, 30, 60, 38, '#4f938c', 0], [150, 120, 70, 44, '#5a9d94', 0], [60, -190, 80, 46, '#549690', 0], [-60, 200, 90, 40, '#5a9d94', 0], [-190, 60, 60, 50, '#4f938c', 0], [-175, -90, 26, 66, '#62a3a6', -.08]]) { const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({color: c, fog: false})); m.scale.set(w, h, w * .7); m.position.set(x, -4, z); m.rotation.z = lean; far.add(m); }
    group.add(new T.HemisphereLight('#dcefff', '#b89d72', 1.75));
    const sun = new T.DirectionalLight('#fff0cf', 2.3); sun.position.set(-40, 60, 25); group.add(sun);
    const back = new T.DirectionalLight('#9fc4ff', .7); back.position.set(40, 25, -40); group.add(back);

    // floors
    const flat = (geo, map, x, y, z) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({map})); m.rotation.x = -PI / 2; m.position.set(x, y, z); group.add(m); return m; };
    flat(new T.CircleGeometry(49, 60), paint(128, 128, (g, s) => { g.fillStyle = '#e6d8b9'; g.fillRect(0, 0, s, s); [[0, 0], [64, 0], [0, 64], [64, 64]].forEach(([x, y], i) => { g.fillStyle = ['#e9dcc0', '#dfcfae', '#dccba8', '#eadfc6'][i]; g.fillRect(x + 1, y + 1, 62, 62); }); }, [38, 38]), 0, 0, 0);
    const waves = paint(256, 256, (g, s) => { g.fillStyle = '#f4ead4'; g.fillRect(0, 0, s, s); g.fillStyle = '#4a5f9c'; for (const y of [0, 128, 256]) { g.beginPath(); for (let x = 0; x <= s; x += 4) g.lineTo(x, y - 24 + 34 * Math.sin(x / s * 2 * PI)); for (let x = s; x >= 0; x -= 4) g.lineTo(x, y + 24 + 34 * Math.sin(x / s * 2 * PI)); g.fill(); } }, [7, 7]);
    flat(new T.CircleGeometry(15, 60), waves, 0, .02, 0);
    flat(new T.RingGeometry(15, 15.9, 60), paint(64, 64, azulejo, [30, 30]), 0, .03, 0);
    const lawn = new T.Mesh(new T.RingGeometry(48, 120, 60), new T.MeshLambertMaterial({color: '#3f8a4c'})); lawn.rotation.x = -PI / 2; lawn.position.y = -.05; group.add(lawn);

    // the fountain: an open book on a column, and the water that falls from it
    add(piece(rod(3, 3.1, .55, 20), WHITE, [0, .27, 0]), piece(rod(3.15, 3.15, .12, 20), BLUE, [0, .6, 0]), piece(rod(2.7, 2.7, .04, 20), '#58c0e0', [0, .62, 0]), piece(rod(.32, .5, 1.9, 10), WHITE, [0, 1.3, 0]), piece(rod(1.35, .5, .35, 14), WHITE, [0, 2.2, 0]), piece(rod(1.2, 1.2, .05, 14), '#7fd8ee', [0, 2.38, 0]), piece(rod(.14, .2, .9, 8), WHITE, [0, 2.8, 0]),
      ...[-1, 1].map(s => piece(box(.8, .07, .95), GOLD, [s * .38, 3.4, 0], [0, 0, s * .28])), ...[-1, 1].map(s => piece(box(.72, .05, .86), '#fffdf4', [s * .37, 3.46, 0], [0, 0, s * .28])));
    solids.push({x: 0, z: 0, r: 3.1});

    // imperial palms, lamps, benches and flower beds around the courtyard
    const royal = join([piece(rod(.2, .34, 9.5, 8), '#c9bfae', [0, 4.75, 0]), piece(rod(.19, .2, 1.4, 8), '#5fae57', [0, 10.1, 0]), ...Array.from({length: 11}, (_, i) => { const a = i * .571, c = Art.flora.green[i % 4]; return [piece(box(1.7, .05, .42), c, [Math.cos(a) * .85, 11.1, Math.sin(a) * .85], [0, -a, .3]), piece(box(1.6, .04, .34), c, [Math.cos(a) * 2.15, 10.95, Math.sin(a) * 2.15], [0, -a, -.5]), piece(box(.8, .03, .2), c, [Math.cos(a) * 3, 10.25, Math.sin(a) * 3], [0, -a, -1])]; }).flat()]);
    const lamps = [];
    for (let i = 0; i < 12; i++) {
      const a = PI / 12 + i * PI / 6, x = Math.cos(a) * 18, z = Math.sin(a) * 18; solids.push({x, z, r: .55});
      const g = royal.clone(); g.applyMatrix4(new T.Matrix4().makeRotationY(i).setPosition(x, 0, z)); add(piece(g, null));
      around(a, 18, [piece(rod(1.15, 1.25, .35, 12), WHITE, [0, .17, 0]), piece(rod(1.05, 1.05, .1, 12), '#4b7d3a', [0, .36, 0]), ...Array.from({length: 7}, (_, k) => piece(ball(.2, 0), ['#ff4f7d', '#ff8a3d', '#ffffff', '#ffd24a'][(k + i) % 4], [Math.cos(k * .9) * .78, .5, Math.sin(k * .9) * .78]))]);
      if (i % 2) { const b = a + PI / 12; around(b, 13.6, [piece(box(2.2, .1, .55), '#8a4f2a', [0, .5, 0]), piece(box(2.2, .5, .08), '#8a4f2a', [0, .85, .28], [-.15, 0, 0]), ...[-.9, .9].map(s => piece(box(.09, .5, .5), IRON, [s, .25, 0]))]); }
      const [lx, lz] = [Math.cos(a) * 15.9, Math.sin(a) * 15.9]; if (i % 2 === 0) { around(a, 15.9, [piece(rod(.05, .09, 3.2, 6), IRON, [0, 1.6, 0]), piece(box(.34, .42, .34), '#ffe9a8', [0, 3.35, 0]), piece(cone(.34, .3, 4), IRON, [0, 3.7, 0], [0, PI / 4, 0])]); lamps.push([lx, 3.35, lz]); }
    }

    // the six halls
    const tiles = new T.MeshLambertMaterial({map: paint(64, 64, azulejo, [34, 1.2]), side: T.BackSide}), plaster = new T.MeshLambertMaterial({color: WHITE, side: T.BackSide}), tilesOnRoof = new T.MeshLambertMaterial({color: ROOF, side: T.DoubleSide, flatShading: true});
    const arc = 1.83, rounds = [], hallOf = {};
    ORDER.forEach((field, i) => {
      const a = angle(i), [cx, cz] = at(a, 0, 0), h = new T.Group(), color = Art.SCHOOL[field]; h.position.set(cx, 0, cz); h.rotation.y = facing(a); group.add(h);
      const curve = (rt, rb, height, y, mat, from = -arc, to = arc, n = 28) => { const m = new T.Mesh(new T.CylinderGeometry(rt, rb, height, n, 1, true, from, to - from), mat); m.position.y = y; h.add(m); return m; };
      curve(HALL, HALL, 5.2, 2.6, plaster); curve(HALL - .06, HALL - .06, 1.15, .58, tiles); curve(13.1, 9.3, 1.5, 5.2, tilesOnRoof);
      const pic = mural(field, halls[field] || ''); pic.wrapS = T.RepeatWrapping; pic.repeat.x = -1; pic.offset.x = 1; // seen from inside
      curve(HALL - .1, HALL - .1, 3.95, 3.12, new T.MeshLambertMaterial({map: pic, side: T.BackSide, emissive: '#334', emissiveIntensity: .3}), -.35, .35, 12);
      const floor = new T.Mesh(new T.CircleGeometry(ARENA + 1, 48), new T.MeshLambertMaterial({map: inlay(field, i)})); floor.rotation.x = -PI / 2; floor.position.y = .04; h.add(floor);
      const ring = new T.Mesh(new T.RingGeometry(ARENA - .15, ARENA + .25, 64), new T.MeshBasicMaterial({color, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide})); ring.rotation.x = -PI / 2; ring.position.y = .09; h.add(ring);
      const fence = new T.Mesh(new T.CylinderGeometry(ARENA + .1, ARENA + .1, 2.4, 48, 1, true), new T.MeshBasicMaterial({color, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide})); fence.position.y = 1.2; h.add(fence);
      const bits = [];
      for (let k = -2.5; k <= 2.5; k++) { const t = k * .7, x = Math.sin(t) * 10.9, z = Math.cos(t) * 10.9; bits.push(piece(rod(.09, .12, 4.6, 7), IRON, [x, 2.3, z]), piece(rod(.22, .12, .3, 7), GOLD, [x, 4.5, z]), piece(rod(.2, .2, .3, 7), IRON, [x, .15, z])); const [X, Z] = at(a, x, z); solids.push({x: X, z: Z, r: .22}); }
      for (const s of [-1, 1]) { const x = s * 9.6, z = -8.3, [X, Z] = at(a, x, z); solids.push({x: X, z: Z, r: .3}); bits.push(piece(rod(.07, .1, 5.6, 6), IRON, [x, 2.8, z]), piece(ball(.17), GOLD, [x, 5.7, z]), piece(box(1.5, .06, .06), IRON, [x - s * .75, 5.3, z]), piece(box(1.3, 2.9, .05), color, [x - s * .8, 3.8, z]), piece(cone(.65, .7, 4), color, [x - s * .8, 2.05, z], [PI, PI / 4, 0], [1.4, 1, .06]), piece(box(1.3, .16, .07), GOLD, [x - s * .8, 4.9, z]), piece(rod(.3, .3, .07, 14), WHITE, [x - s * .8, 3.9, z], [PI / 2, 0, 0], [1.4, 1.5, 1.4])); }
      // benches with other students, who watch
      const crowd = []; for (const t of [-1.5, -1.2, -.72, .72, 1.2, 1.5]) { const x = Math.sin(t) * 11.35, z = Math.cos(t) * 11.35; bits.push(piece(box(1.9, .1, .5), '#8a4f2a', [x, .45, z], [0, t, 0]), piece(box(1.7, .4, .1), '#6d3b1e', [x, .22, z], [0, t, 0])); for (const o of [-.45, .45]) if (r() < .72) crowd.push(...pupil(x + Math.cos(t) * o, z - Math.sin(t) * o, t, r)); }
      const watch = new T.Mesh(join(crowd), new T.MeshLambertMaterial({vertexColors: true})); h.add(watch);
      around(a, FAR, bits); for (let t = -arc; t <= arc; t += .1) { const [x, z] = at(a, Math.sin(t) * HALL, Math.cos(t) * HALL); solids.push({x, z, r: .75}); }
      rounds.push({ring, fence, watch}); hallOf[field] = {x: cx, z: cz, a, light(on) { rounds[i].on = on; }};
    });

    // what stands between the halls
    const front = (a, w, h, more, far = 40) => { around(a, far, [piece(box(w, h, 5), WHITE, [0, h / 2, 2.5]), piece(box(w + .1, .9, 5.1), BLUE, [0, .45, 2.5]), piece(box(w + .5, .25, 5.6), '#f0dfbd', [0, h + .1, 2.5]), ...[-1, 1].map(s => piece(box(w + .8, .2, 3.6), ROOF, [0, h + 1.05, 2.5 + s * 1.5], [s * .55, 0, 0])), ...more]); wallOf(a, -w / 2 - .5, w / 2 + .5, .3, far); };
    const pane = (x, y, w = 1.1, h = 1.8) => [piece(box(w + .3, h + .3, .1), '#f0dfbd', [x, y, -.03]), piece(box(w, h, .12), '#26407c', [x, y, -.05]), piece(box(w, .07, .14), WHITE, [x, y, -.06]), piece(box(.07, h, .14), WHITE, [x, y, -.06]), ...[-1, 1].map(s => piece(box(w * .5, h, .08), BLUE, [x + s * (w * .75 + .1), y, -.05]))];
    const door = (x, w = 1.7, h = 2.9, c = BLUE) => [piece(box(w + .4, h + .25, .12), '#f0dfbd', [x, h / 2 + .1, -.04]), piece(box(w, h, .14), c, [x, h / 2, -.06]), piece(box(.05, h, .16), '#122a78', [x, h / 2, -.07]), piece(ball(.07, 0), GOLD, [x + .2, h * .45, -.16])];
    // the main building, with the clock
    front(0, 18, 8.2, [...[-7, -4.4, 4.4, 7].flatMap(x => [...pane(x, 2.4, .9), ...pane(x, 5.7, .9)]), ...pane(0, 6, 1.4, 1.7), ...door(0, 2.4, 3.6), piece(rod(1.5, 1.5, .14, 18, 1), GOLD, [0, 3.9, -.02], [PI / 2, 0, 0], [1, 1, .55]), ...[0, 1, 2].map(k => piece(box(5.4 - k * .8, .18, 1.6 - k * .4), STONE, [0, .09 + k * .18, -.8 + k * .2])),
      ...[-1, 1].map(s => piece(rod(.22, .26, 4.4, 10), WHITE, [s * 2, 2.6, -.75])), piece(box(5.2, .35, 1.5), '#f0dfbd', [0, 4.9, -.6]),
      piece(box(4.6, 7, 4.6), WHITE, [0, 11.6, 2.6]), piece(box(5.1, .35, 5.1), '#f0dfbd', [0, 9.6, 2.6]), piece(box(5.1, .35, 5.1), '#f0dfbd', [0, 15.1, 2.6]), piece(rod(1.55, 1.55, .2, 24), BLUE, [0, 12.3, .25], [PI / 2, 0, 0]), piece(rod(1.35, 1.35, .24, 24), '#fffdf4', [0, 12.3, .23], [PI / 2, 0, 0]), piece(box(.1, 1, .05), IRON, [.2, 12.65, .06], [0, 0, .5]), piece(box(.09, .75, .05), IRON, [-.3, 12.45, .06], [0, 0, -1.1]), ...wheel(12, 1.15, 0, 12.3).map(([x, y]) => piece(box(.09, .09, .05), IRON, [x, y, .08])),
      piece(new T.SphereGeometry(2.3, 14, 8, 0, 7, 0, PI / 2), BLUE, [0, 15.2, 2.6]), piece(rod(.08, .1, 1.6, 6), GOLD, [0, 18, 2.6]), piece(ball(.25), GOLD, [0, 18.8, 2.6])], 41);
    // the kitchen
    front(PI / 3, 15, 4.6, [...door(-4.6, 1.6, 2.7, '#8a4f2a'), ...pane(5, 2.6), piece(box(4, 3.4, .5), '#b5613c', [.4, 1.7, -.1]), piece(rod(1.35, 1.35, .6, 14), '#231518', [.4, 1.25, -.2], [PI / 2, 0, 0]), piece(box(2.7, 1.25, .6), '#231518', [.4, .62, -.2]), piece(cone(.55, 1.1, 6), '#ff8a2b', [.2, .75, -.45], [0, 0, 0], [1, 1, .5]), piece(cone(.35, .9, 6), '#ffd24a', [.6, .65, -.5], [0, 0, 0], [1, 1, .5]), piece(box(1.4, 4, 1.4), '#b5613c', [.4, 6.2, 2]), piece(rod(.75, .75, 1.1, 10), '#8a4f2a', [-1.9, .55, -1]), piece(rod(.78, .78, .08, 10), IRON, [-1.9, .8, -1]), piece(box(3, .12, 1.1), '#a8683a', [4.9, .95, -2]), ...[-1.3, 1.3].map(s => piece(box(.12, .95, .9), '#7a4826', [4.9 + s, .47, -2])), ...[-.9, -.3, .4, 1].map((x, k) => piece(ball(.19, 0), ['#ff8a3d', '#ffd24a', '#5fae57', '#e2382a'][k], [4.9 + x, 1.15, -2])), piece(rod(.35, .25, .4, 9), '#c96a3a', [-3, .2, -1.4])]);
    { const [x, z] = at(PI / 3, 4.9, -2, 40); solids.push({x, z, r: 1.3}); }
    // the library
    front(2 * PI / 3, 16, 6.4, [...door(0, 2, 3.2, '#23743f'), ...[-5.8, -3.3, 3.3, 5.8].flatMap(x => [piece(box(1.5, 4, .1), '#f0dfbd', [x, 3, -.03]), piece(rod(.75, .75, .1, 12), '#f0dfbd', [x, 5, -.03], [PI / 2, 0, 0]), piece(box(1.2, 3.8, .12), '#26407c', [x, 3, -.06]), piece(rod(.6, .6, .12, 12), '#26407c', [x, 4.900, -.06], [PI / 2, 0, 0]), piece(box(.07, 4.4, .15), WHITE, [x, 3.200, -.07]), piece(box(1.2, .07, .15), WHITE, [x, 3.6, -.07])]),
      ...[-4.6, 4.6].flatMap(x => [piece(box(3, 2, .6), '#7a4826', [x, 1, -1.2]), ...[0, 1].flatMap(row => Array.from({length: 11}, (_, k) => piece(box(.2, .62 + (k * 7 % 3) * .08, .3), ['#b3261e', '#1f41b4', '#23743f', '#e0a92a', '#6d2f8c', '#d9ccb0'][(k * 5 + row) % 6], [x - 1.3 + k * .26, .52 + row * .9, -1.45])))])]);
    for (const s of [-4.6, 4.6]) for (const o of [-.8, .8]) { const [x, z] = at(2 * PI / 3, s + o, -1.2, 40); solids.push({x, z, r: .8}); }
    // the observatory, and the lamp house
    front(4 * PI / 3, 14, 4.6, [...door(-4.2, 1.6), ...pane(4.2, 2.6), piece(rod(3.4, 3.5, 4.6, 18), WHITE, [0, 2.3, .6]), piece(rod(3.55, 3.55, .5, 18), BLUE, [0, 4.6, .6]), piece(new T.SphereGeometry(3.4, 18, 9, 0, 7, 0, PI / 2), '#5fb0a0', [0, 4.8, .6]), piece(new T.SphereGeometry(3.46, 4, 9, 1.5 * PI - .16, .32, 0, PI / 2), '#22314f', [0, 4.8, .6]), piece(rod(.32, .42, 3.6, 10), GOLD, [0, 7, -2.300], [-.9, 0, 0]), piece(box(1.3, 2.3, .2), '#8a4f2a', [0, 1.15, -2.850])]);
    { const [x, z] = at(4 * PI / 3, 0, .6, 40); solids.push({x, z, r: 3.6}); }
    front(5 * PI / 3, 15, 5, [...door(0, 1.8, 3), ...pane(-5, 2.8), ...pane(5, 2.8), ...[-3, 3].flatMap(x => [piece(box(1.9, .08, .5), IRON, [x, 3.6, -.5]), piece(box(1.9, .08, .5), IRON, [x, 2.5, -.5]), piece(box(1.9, .08, .5), IRON, [x, 1.4, -.5]), ...[-.6, 0, .6].flatMap(o => [3.9, 2.8, 1.7].map(y => piece(box(.26, .4, .26), '#ffdf8a', [x + o, y, -.55])))])]);
    // the gate back to the trail
    around(PI, 43, [...[-1, 1].flatMap(s => [piece(box(1.3, 5, 1.3), WHITE, [s * 3, 2.5, 0]), piece(box(1.4, 1.5, 1.4), BLUE, [s * 3, .75, 0]), piece(box(1.8, .3, 1.8), ROOF, [s * 3, 5.1, 0]), piece(ball(.42), GOLD, [s * 3, 5.65, 0]), piece(box(8, 3.2, .9), WHITE, [s * 7.6, 1.6, 0]), piece(box(8, .9, 1), BLUE, [s * 7.6, .45, 0]), piece(box(8.2, .25, 1.3), ROOF, [s * 7.6, 3.3, 0]), ...Array.from({length: 4}, (_, i) => piece(rod(.05, .05, 3.6, 5), IRON, [s * 2.3, 1.85, .2 + i * .5]))]), piece(new T.TorusGeometry(2.3, .13, 5, 18, PI), IRON, [0, 4.7, 0]), piece(new T.TorusGeometry(.6, .06, 5, 18), GOLD, [0, 5.7, 0])]);
    wallOf(PI, -11.500, -2.900, 0, 43); wallOf(PI, 2.900, 11.500, 0, 43);
    // the small green gate beside it, which nobody uses
    around(PI, 42.4, [piece(box(2, 2.7, .3), '#d9ccb0', [-8, 1.35, .1]), piece(box(1.6, 2.4, .34), '#2f7a4a', [-8, 1.2, .06]), ...[-.5, 0, .5].map(o => piece(box(.05, 2.4, .38), '#1f5a36', [-8 + o, 1.2, .05])), piece(ball(.08, 0), GOLD, [-7.45, 1.2, -.16]), ...Array.from({length: 16}, (_, i) => piece(ball(.28, 0), ['#3f8a4c', '#2f6f3c', '#8a5fd0', '#5fae57'][i % 4], [-8 + Math.cos(i * .42) * 1.25 * (i % 2 ? 1 : 1.12), 1.5 + Math.sin(i * .42) * 1.5, -.02], [0, i, 0], [1, .8, .7]))]);

    const solid = new T.Mesh(join(stone), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})); group.add(solid);

    // the jungle looks over the walls
    const leafy = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), plants = [], many = (geo, n, near, wide, a, b) => { const m = new T.InstancedMesh(geo, leafy, n), M = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(); for (let i = 0; i < n; i++) { let t = r(0, 2 * PI), d = near + r(0, wide), s = r(a, b); if (Math.abs(Math.abs(t) - PI) < .09) t += .22; M.compose(new T.Vector3(Math.cos(t) * d, -.1, Math.sin(t) * d), q.setFromEuler(new T.Euler(0, r(0, 6), 0)), new T.Vector3(s, s * r(.9, 1.25), s)); m.setMatrixAt(i, M); m.setColorAt(i, c.setHSL(.28, .25, r(.72, .95))); } m.frustumCulled = false; group.add(m); plants.push(m); };
    many(Art.flora.jatoba(0), 80, 54, 30, 1.1, 1.9); many(Art.flora.jatoba(1), 60, 54, 30, 1, 1.8); many(Art.flora.palm, 60, 51, 26, 1.1, 1.8); many(Art.flora.banana, 50, 50, 8, 1, 1.9);
    many(join([piece(rod(.05, .05, 4, 4), '#6b4423', [0, 2, 0])]), 4, 54, 2, 1, 1);

    // Orvalho's lamps drift over the courtyard
    const n = 110, fp = new Float32Array(n * 3), base = Array.from({length: n}, () => [r(0, 2 * PI), r(4, 33), r(4.6, 8.5), r(0, 9)]), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    const float = new T.Points(fg, new T.PointsMaterial({map: Art.dotTex, color: '#fff0a0', size: .55, transparent: true, depthWrite: false})); float.frustumCulled = false; group.add(float); /** Half of them go out when nobody has been paid. */ const dim = on => fg.setDrawRange(0, on ? n / 5 | 0 : n);
    const drops = 80, dp = new Float32Array(drops * 3), dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const water = new T.Points(dg, new T.PointsMaterial({map: Art.dotTex, color: '#d8f6ff', size: .3, transparent: true, depthWrite: false})); water.frustumCulled = false; group.add(water);

    // ---------------------------------------------------------------- the olympiad of the day: eight desks, a blackboard, an hourglass, and one chair that is still free
    { const q = Art.random(10), bits = [], sand = [], [bx, bz] = [0, 14.3];
      [-4.5, -1.5, 1.5, 4.5].forEach((x, i) => [8.2, 10.7].forEach((z, k) => {
        bits.push(piece(box(1.25, .07, .7), '#a5673c', [x, .78, z + .55]), ...[-.55, .55].map(s => piece(box(.07, .76, .6), '#7a4826', [x + s, .38, z + .55])), piece(box(.7, .07, .45), '#8a5a33', [x, .42, z - .2]), piece(box(.6, .42, .06), '#8a5a33', [x, .74, z - .44]), ...[-.28, .28].map(s => piece(box(.06, .42, .4), '#7a4826', [x + s, .2, z - .2])), piece(box(.32, .02, .42), '#fffdf4', [x - .1, .825, z + .52], [0, .12, 0]), piece(rod(.03, .04, .08, 6), '#1f41b4', [x + .42, .85, z + .62])); solids.push({x, z: z + .3, r: .75});
        if (i !== 1 || k) bits.push(...pupil(x, z - .16, PI, q)); }));
      bits.push(...[-1.9, 1.9].map(s => piece(box(.14, 3.1, .14), '#6a4630', [bx + s, 1.55, bz])), piece(box(4.1, 2.1, .1), '#6a4630', [bx, 2.05, bz + .06]), piece(box(4.4, .16, .3), GOLD, [bx, 3.16, bz]), piece(box(3, .06, .22), '#8a5a33', [bx, .98, bz - .12]), piece(box(1, .75, .6), '#7a1f2c', [bx + 3.2, .38, bz - .3]), piece(rod(.34, .34, .06, 12), GOLD, [bx + 3.2, .8, bz - .3]), piece(rod(.34, .34, .06, 12), GOLD, [bx + 3.2, 1.72, bz - .3]), ...[0, 1, 2].map(i => piece(rod(.03, .03, .9, 5), GOLD, [bx + 3.2 + Math.cos(i * 2.1) * .3, 1.26, bz - .3 + Math.sin(i * 2.1) * .3])), piece(cone(.24, .42, 10), '#dff2ff', [bx + 3.2, 1.03, bz - .3]), piece(cone(.24, .42, 10), '#dff2ff', [bx + 3.2, 1.49, bz - .3], [PI, 0, 0]), piece(cone(.17, .2, 10), '#ffc53d', [bx + 3.2, .95, bz - .3]));
      for (const [i, c] of ['#5a3018', '#7a4526', '#5a3018'].entries()) sand.push(piece(box(.3, .06, .5), c, [bx - 3.1 + i * .34, .92, bz - .3]), piece(box(.31, .03, .2), '#ffd34f', [bx - 3.1 + i * .34, .94, bz - .3])); bits.push(piece(box(1.3, .9, .7), '#7a1f2c', [bx - 2.76, .44, bz - .3]), ...sand); solids.push({x: bx - 2.8, z: bz - .3, r: .7}, {x: bx + 3.2, z: bz - .3, r: .6}, ...[-1.4, 0, 1.4].map(x => ({x, z: bz, r: .6})));
      group.add(new T.Mesh(join(bits), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))); const board = new T.Mesh(new T.PlaneGeometry(3.7, 1.85), new T.MeshLambertMaterial({map: paint(740, 370, (g, w, h) => { g.fillStyle = '#1f3f35'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f7ea'; g.textAlign = 'center'; g.font = '64px "IM Fell Double Pica", Georgia, serif'; g.fillText("Olimpíada do dia", w / 2, 82); g.font = '40px Georgia, serif'; g.fillStyle = '#ffe9a8'; g.fillText("10 problemas, 6 áreas", w / 2, 158); g.fillStyle = '#d6ecff'; g.fillText("Certo: 7 pontos. Rápido: mais 3.", w / 2, 224); g.fillStyle = '#ffd0b0'; g.fillText("As medalhas são de chocolate", w / 2, 300); })})); board.position.set(bx, 2.07, bz - .001); board.rotation.y = PI; group.add(board); }

    // ---------------------------------------------------------------- the tribunal, in front of the main building
    { const m = new T.Mesh(join(Town.cart()), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})); m.position.set(-29.5, 0, -4.4); m.rotation.y = PI / 2; group.add(m); for (const x of [-31.9, -30.7, -29.5, -28.3]) solids.push({x, z: -4.4, r: .75}); }
    const court = new T.Group(), proofs = [], seats = [], bench = []; court.visible = false; group.add(court);
    bench.push(piece(box(3.8, .5, 11), STONE, [37.5, .25, 0]), piece(box(.5, .25, 11), STONE, [35.4, .12, 0]), piece(box(1.1, 1.05, 8.8), '#7a1f2c', [35.95, 1, 0]), piece(box(1.3, .1, 9.1), '#5a3420', [35.95, 1.55, 0]), piece(box(.04, .14, 8.9), GOLD, [35.36, 1.42, 0]), ...[-3.5, -1.8, 0, 1.8, 3.5].flatMap((z, i) => [piece(box(.16, i === 2 ? 2.9 : 2.3, 1), '#4a2a1a', [38.5, .5 + (i === 2 ? 1.45 : 1.15), z]), piece(ball(.12), GOLD, [38.5, i === 2 ? 3.5 : 2.9, z]), piece(box(.4, .04, .3), '#fffdf4', [35.9, 1.62, z + .3], [0, .3, 0])]), piece(rod(.07, .07, .24, 8), '#8a5a33', [35.8, 1.7, -.5], [0, 0, PI / 2]), piece(rod(.02, .02, .4, 5), '#8a5a33', [35.8, 1.7, -.3], [PI / 2, 0, 0]),
      piece(rod(.06, .1, 1.05, 7), IRON, [28.3, .52, 0]), piece(rod(.35, .4, .08, 12), IRON, [28.3, .04, 0]), piece(box(.5, .05, .7), '#8a4f2a', [28.3, 1.1, 0], [0, 0, -.4]));
    ORDER.forEach((f, i) => { const x = [33.8, 29.8, 25.4][i % 3], z = (i < 3 ? -1 : 1) * [5.2, 5.4, 6.8][i % 3], c = Art.SCHOOL[f]; bench.push(piece(rod(.05, .08, 5.2, 6), IRON, [x, 2.6, z]), piece(ball(.13), GOLD, [x, 5.3, z]), piece(box(.05, .06, 1.3), IRON, [x, 4.95, z]), piece(box(.05, 1.7, 1.15), c, [x, 4.05, z]), piece(cone(.58, .5, 4), c, [x, 2.98, z], [PI, PI / 4, 0], [.06, 1, 1.4]), piece(box(.07, .14, 1.15), GOLD, [x, 4.7, z])); seats.push({x, z, r: .15}); });
    { const q = Art.random(77); for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), x = 19.2 + (k % 5) * .95 + q(-.15, .15), z = side * (9.2 + Math.floor(k / 5) * 1.15 + (k % 5) * -.28); bench.push(...pupil(x, z, Math.atan2(x - 31, z), q)); } }
    court.add(new T.Mesh(join(bench), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})));
    for (let z = -5; z <= 5; z += .9) seats.push({x: 35.9, z, r: .75}); seats.push({x: 28.3, z: 0, r: .4});
    // every answer that holds leaves a figure in the air above the board: a triangle, a square, and so on to the heptagon
    for (let i = 0; i < 5; i++) { const n = i + 3, g = new T.Group(), p = wheel(n, .72, 0, 0), bar = (a, b, w) => piece(rod(w, w, Math.hypot(b[0] - a[0], b[1] - a[1]), 5), '#fff', [0, -(a[1] + b[1]) / 2, (a[0] + b[0]) / 2], [Math.atan2(b[0] - a[0], -(b[1] - a[1])), 0, 0]), list = [piece(new T.TorusGeometry(.95, .035, 5, 40), '#fff', [0, 0, 0], [0, PI / 2, 0])]; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) list.push(bar(p[a], p[b], b - a === 1 || b - a === n - 1 ? .035 : .014));
      const ink = new T.MeshBasicMaterial({color: ['#ffe08a', '#ffd34f', '#ffe9b0', '#ffd34f', '#fff3cf'][i], fog: false}), halo = new T.Sprite(new T.SpriteMaterial({map: Art.dotTex, color: '#ffb52e', transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending})); halo.scale.setScalar(3.6); g.add(new T.Mesh(join(list), ink), halo); g.position.set(35.4, 5.5 + (i === 2 ? .5 : i % 4 ? .25 : 0), (i - 2) * 2.15); g.scale.setScalar(.001); court.add(g); proofs.push({g, on: false, size: 0}); }
    const tribunal = {stand: [26.4, 0, -PI / 2], get on() { return sitting; }, set(on, done = 0) { if (on !== sitting) { sitting = on; court.visible = on; if (on) solids.push(...seats); else solids.splice(solids.indexOf(seats[0]), seats.length); } proofs.forEach((p, i) => { p.on = i < done; if (!done) p.size = 0; }); }};

    return {group, dim, tribunal, name: "Escola de Magia Matemática do Rio", fog: new T.Fog('#cfe6e2', 55, 190), music: 'school', solids, hallOf, places, DESK: [-1.5, 7.2], acts: [{x: -1.5, z: 6.9, r: 1.9, run: 'contest', say: "Fazer a olimpíada do dia"}], ground: (x, z) => sitting && x > 35.6 && x < 39.4 && Math.abs(z) < 5.5 ? .5 : 0,
      doors: [{to: 'town', by: 'cart', x: -30.4, z: -2.9, r: 3.2, say: "Voltar para a cidade na carroça do Tião"}, {to: 'cave', x: -41.2, z: -8, r: 2.6, say: "Pegar o caminho atrás da cachoeira", flag: 'found_cave'}, {to: 'trail', x: -41, z: 0, r: 5, say: "Voltar para a trilha"}], entry: {'': [-35.4, 0, -PI / 2], cave: [-39.4, -7, -PI / 2], cart: [-27.6, -.8, -PI / 2], safe: [-6, 4, -PI / 2]},
      looks: [
        {x: -41.2, z: -8, r: 2.6, say: "Olhar o portão verde", who: "O portão verde", text: ["Um portãozinho no muro, coberto de maracujazeiros. Atrás dele um caminho sobe e se perde entre as samambaias. Em algum lugar lá em cima cai água.", "As dobradiças foram untadas com óleo."]},
        {x: 37.6, z: 4.6, r: 2.6, say: "Ler a parede", who: "A parede do grande salão", text: ["Os nomes dos diretores, em ouro. São nove, e sobra bastante parede."], now: flag => flag('victory') && ["Uma parede nova, e ainda não está pronta. Joaquim. Bento. Rosa. Teresa. Firmina. Zacarias. Chico. Depois os nomes do livro da Luzia, todos os quarenta e três. Depois aqueles que ninguém pôde trazer para casa.", "Embaixo deles há uma linha para as aldeias da Índia, da China, do Japão, do Egito, da Alemanha e da Nova Inglaterra, e ela diz: “continua, à medida que as cartas chegarem”.", "Os diretores continuam lá. Foram para o fundo, e as letras ficaram menores."]}],
      keep(o) { const d = Math.hypot(o.x, o.z), most = 46; if (d > most) { o.x *= most / d; o.z *= most / d; } if (o.x < -41.6) o.x = -41.6; },
      thin() { for (const m of plants) m.count = Math.ceil(m.count * .5); },
      update(t, cam) {
        for (let i = 0; i < n; i++) { const b = base[i], a = b[0] + t * .02; fp[i * 3] = Math.cos(a) * b[1]; fp[i * 3 + 1] = b[2] + Math.sin(t * .6 + b[3]) * .35; fp[i * 3 + 2] = Math.sin(a) * b[1]; } fg.attributes.position.needsUpdate = true;
        for (let i = 0; i < drops; i++) { const k = (t * .8 + i / drops * 3) % 1, a = i * 2.4; dp[i * 3] = Math.cos(a) * (1.3 + k * .75); dp[i * 3 + 1] = 2.4 + k * .5 - k * k * 2.2; dp[i * 3 + 2] = Math.sin(a) * (1.3 + k * .75); } dg.attributes.position.needsUpdate = true;
        rounds.forEach(({ring, fence, watch, on}, i) => { ring.material.opacity += ((on ? .85 + .15 * Math.sin(t * 5) : 0) - ring.material.opacity) * .1; fence.material.opacity += ((on ? .1 + .04 * Math.sin(t * 3) : 0) - fence.material.opacity) * .1; ring.visible = ring.material.opacity > .01; fence.visible = fence.material.opacity > .01; watch.position.y = on ? Math.abs(Math.sin(t * 6 + i)) * .07 : 0; });
        if (sitting) proofs.forEach((p, i) => { p.size += ((p.on ? 1 : 0) - p.size) * .06; p.g.scale.setScalar(Math.max(.001, p.size)); p.g.rotation.y = (1 - p.size) * 5 + Math.sin(t * .5 + i) * .22; });
        sky.position.set(cam.x, 0, cam.z); far.position.set(cam.x * .85, 0, cam.z * .85);
      }};
  }
  /** A student on a bench, as pieces. */
  function pupil(x, z, t, r) {
    const robe = Object.values(Art.SCHOOL)[Math.floor(r(0, 5.99))], c = new T.Color(robe).multiplyScalar(.6).getStyle(), skin = ['#5a3420', '#8a5434', '#c08a62', '#6f4227', '#e0b08a'][Math.floor(r(0, 4.99))], hat = r() < .6, face = [Math.sin(t) * -1, Math.cos(t) * -1];
    return [piece(rod(.19, .3, .6), c, [x, .82, z]), piece(box(.42, .18, .4), c, [x + face[0] * .2, .58, z + face[1] * .2], [0, t, 0]), piece(ball(.17), skin, [x, 1.28, z]), piece(ball(.175), ['#20130d', '#3b2314', '#101018'][Math.floor(r(0, 2.99))], [x - face[0] * .04, 1.33, z - face[1] * .04], [0, 0, 0], [1, .9, 1]), ...(hat ? [piece(rod(.36, .36, .03, 10), c, [x, 1.41, z]), piece(cone(.2, .42, 8), c, [x, 1.62, z])] : [])];
  }

  // ---------------------------------------------------------------- people
  const LOOKS = {
    lucas: {gown: '#1c2f7a', stole: GOLD, skin: '#6b4226', hair: '#f1ede2', style: 'short', beard: '#f1ede2', long: true, glasses: true, hold: 'staff', size: 1.06},
    joao_da_silva: {gown: '#17151d', stole: '#a3172a', skin: '#d9a884', hair: '#15100e', style: 'slick', moustache: true, hat: 'top', hold: 'notebook', size: 1.07},
    helena_duarte: {gown: '#3f2670', skin: '#c99872', hair: '#8f8b93', style: 'bun', hold: 'slate', size: 1.04},
    baltasar_couto: {gown: '#24545a', skin: '#e2b592', hair: '#7a6a5a', style: 'bald', beard: '#7a6a5a', glasses: true, hold: 'ledger', wide: 1.35},
    ines_vidal: {gown: '#24559c', skin: '#9c6340', hair: '#2a1710', style: 'long', hat: 'sun', hold: 'compass'},
    otavio_reis: {gown: '#8a6a14', skin: '#b97f58', hair: '#cfc8bb', style: 'wild', beard: '#cfc8bb', hold: 'dice', size: .98},
    rosa_amaral: {gown: '#1c7a41', skin: '#5b3520', style: 'wrap', wrap: '#ffd24a', beads: true, hold: 'book'},
    carolina: {gown: '#7a4ac0', stole: Art.SCHOOL.algebra, skin: '#7a4a2c', hair: '#1d1210', style: 'curly', hold: 'book'},
    matheus: {gown: '#b5552a', stole: Art.SCHOOL.analysis, skin: '#e0b08a', hair: '#5a3218', style: 'short', beard: '#5a3218', hold: 'book'},
    luis: {gown: '#3a76c4', stole: Art.SCHOOL.geometry, skin: '#a9714a', hair: '#20130d', style: 'short', hat: 'straw', hold: 'compass'},
    marcos: {gown: '#2f8f58', stole: Art.SCHOOL.combinatorics, skin: '#4f2f1d', style: 'bald', glasses: true, hold: 'dice'},
    pedro: {gown: '#23858c', stole: Art.SCHOOL.statistics, skin: '#d9a884', hair: '#a7a3a0', style: 'short', glasses: true, hold: 'ledger'},
    sergio: {gown: '#c49a20', stole: Art.SCHOOL.probability, skin: '#8f5c3a', hair: '#20130d', style: 'curly', moustache: true, hold: 'dice'},
    celia: {gown: '#c94f3a', skin: '#4f2f1d', style: 'wrap', wrap: '#fffdf4', apron: true, hold: 'ladle', wide: 1.15},
    damiao: {gown: '#5b7a3a', skin: '#5b3520', hair: '#b8b2a6', style: 'short', beard: '#b8b2a6', hat: 'straw', hold: 'rake'},
    orvalho: {gown: '#2c6f8f', skin: '#a8dce6', hair: '#e8fbff', style: 'long', ears: true, hold: 'lantern', size: .68},
    neblina: {gown: '#6a5b8f', skin: '#cfc2ea', hair: '#ffffff', style: 'bun', ears: true, glasses: true, hold: 'book', size: .66},
    dalva: {gown: '#8f3f5b', skin: '#8a5434', hair: '#3b2314', style: 'bun', apron: true, hold: 'lantern'},
    inacio: {gown: '#1f1d26', stole: '#fffdf4', skin: '#c99872', hair: '#d8d3c8', style: 'bald', glasses: true, hold: 'book'},
    quiteria: {gown: '#fbf3e0', stole: '#e2382a', skin: '#4f2f1d', style: 'wrap', wrap: '#e2382a', beads: true, tray: true},
    jacira: {gown: '#3f7a4a', stole: '#e8a23a', skin: '#8f5636', hair: '#17110d', style: 'long', beads: true, hold: 'staff'},
    tiao: {gown: '#8a6a3a', stole: '#f0dcae', skin: '#6b4226', hair: '#b8b2a6', style: 'short', beard: '#b8b2a6', hat: 'straw', hold: 'rope', wide: 1.1},
    nico: {gown: '#d9952b', skin: '#8a5434', hair: '#20130d', style: 'curly', size: .66},
    zefa: {gown: '#2f5a66', stole: '#e8a23a', skin: '#5b3520', hair: '#cfc8bb', style: 'bun', hat: 'straw', beads: true, hold: 'lantern', wide: 1.1},
    harrowgate: {gown: '#6a6238', stole: Art.SCHOOL.analysis, skin: '#efb59c', hair: '#b5622c', style: 'short', moustache: true, hat: 'pith', hold: 'notebook', size: 1.06},
    devaki: {gown: '#fbf6e6', stole: GOLD, skin: '#7a4a2c', hair: '#f1ede2', style: 'bun', glasses: true, hold: 'leaves', size: .94},
    moideen: {gown: '#f0ead8', stole: '#2f7a86', skin: '#6b4226', hair: '#fffdf6', style: 'cap', beard: '#d8d3c8', hold: 'oar'},
    chirutha: {gown: '#c2502f', stole: '#ffd24a', skin: '#5b3520', hair: '#17100c', style: 'bun', beads: true, hold: 'basket'},
    gu_yanshi: {gown: '#1f2c4f', stole: Art.SCHOOL.algebra, skin: '#dcb48e', hair: '#d9d6ce', style: 'short', beard: '#d9d6ce', long: true, hat: 'official', badge: true, hold: 'scroll', size: 1.07},
    chen: {gown: '#4a5a4f', stole: '#c9b27a', skin: '#c49670', hair: '#a9a59a', style: 'short', beard: '#c9c5ba', hat: 'cone', hold: 'oar'},
    zhou: {gown: '#7a4a35', stole: '#e8dcb8', skin: '#d6a880', hair: '#2a211d', style: 'bald', moustache: true, apron: true, hold: 'teapot', wide: 1.3},
    shen: {gown: '#a8456a', stole: '#ffd9a0', skin: '#e2ba94', hair: '#1a1414', style: 'bun', hold: 'hoop', size: .96},
    kuroda_genzo: {gown: '#26242e', stole: Art.SCHOOL.geometry, skin: '#ddb492', hair: '#6a6670', style: 'bun', moustache: true, beard: '#6a6670', glasses: true, hold: 'fan', size: 1.05},
    taro: {gown: '#3f5a7a', stole: '#e8dcb8', skin: '#cf9f78', hair: '#3a3036', style: 'wrap', wrap: '#f4efe0', beard: '#8a8580', apron: true, hold: 'mallet', wide: 1.2},
    oyone: {gown: '#7a3f63', stole: '#ffd9a0', skin: '#e6bd98', hair: '#5a5058', style: 'bun', apron: true, hold: 'bucket', size: .95},
    jokei: {gown: '#fbf8ef', stole: '#6a4a9a', skin: '#dcb08a', hair: '#d9d6ce', style: 'short', beard: '#e6e3da', long: true, hat: 'eboshi', hold: 'gohei'},
    delorme: {gown: '#2b3f73', stole: Art.SCHOOL.geometry, skin: '#e6b596', hair: '#4a3a30', style: 'short', moustache: true, beard: '#4a3a30', glasses: true, hat: 'fez', hold: 'compass', size: 1.05},
    idris: {gown: '#3f5f8f', stole: '#d9c79a', skin: '#8a5434', style: 'wrap', wrap: '#f6f0de', beard: '#d8d3c8', hold: 'lantern', size: 1.03},
    nafisa: {gown: '#a83f5f', stole: '#f0c060', skin: '#b07a50', hair: '#1a1210', style: 'veil', wrap: '#f0dcae', hold: 'teapot'},
    bashir: {gown: '#e9dfc6', stole: '#3f8f6a', skin: '#9c6340', hair: '#c8402f', style: 'cap', beard: '#3a2a20', hold: 'rope', wide: 1.1},
    von_stahl: {gown: '#343c48', stole: Art.SCHOOL.combinatorics, skin: '#eec4a6', hair: '#d9d3c4', style: 'slick', moustache: true, glasses: true, badge: true, hold: 'redbook', size: 1.09},
    lotte: {gown: '#8a3440', stole: '#f4e9d0', skin: '#f0c2a0', hair: '#b5732f', style: 'bun', apron: true, hold: 'mug', wide: 1.2},
    veit: {gown: '#2f3d5c', stole: '#c9a24a', skin: '#e2b08c', hair: '#cfc8bb', style: 'short', beard: '#cfc8bb', hat: 'top', hold: 'lantern', size: 1.03},
    anselm: {gown: '#3f5a3a', stole: '#8a5a33', skin: '#d99f78', hair: '#6a4a30', style: 'short', beard: '#6a4a30', hat: 'forester', hold: 'staff', wide: 1.1},
    thorne: {gown: '#22302c', stole: Art.SCHOOL.statistics, skin: '#f0c4aa', hair: '#8a8f98', style: 'slick', beard: '#8a8f98', glasses: true, hat: 'top', hold: 'ledger', size: 1.09},
    abigail: {gown: '#4f6a9a', stole: '#fbf6e6', skin: '#f0c6a8', hair: '#d9d3c8', style: 'bun', apron: true, glasses: true, hold: 'teapot', wide: 1.15},
    nora: {gown: '#7f8f5a', stole: '#fbf6e6', skin: '#f6d4be', hair: '#c2502a', style: 'long', apron: true, hold: 'hoop', size: .92},
    silas: {gown: '#7a4a35', stole: '#c9b27a', skin: '#dba37c', hair: '#e6e1d6', style: 'bald', beard: '#e6e1d6', long: true, hat: 'straw', hold: 'lantern'},
    ruy_falcao: {gown: '#6a2f6a', stole: Art.SCHOOL.probability, skin: '#dca482', hair: '#3a2418', style: 'slick', moustache: true, hat: 'sun', hold: 'dice', size: 1.07},
    dray: {gown: '#d9c08a', stole: Art.SCHOOL.algebra, skin: '#f0bfa0', hair: '#b8622a', style: 'slick', moustache: true, glasses: true, hat: 'pith', hold: 'scroll', size: 1.1},
    yusuf: {gown: '#e8d6b0', stole: '#2f6fd8', skin: '#b8784a', hair: '#1c120c', style: 'wrap', wrap: '#d2402f', beard: '#1c120c', hold: 'spear', wide: 1.14, size: 1.05},
    zahra: {gown: '#1f7f8a', stole: '#f4b93a', skin: '#c98a5a', style: 'veil', wrap: '#e8584a', apron: true, beads: true, hold: 'teapot', wide: 1.18},
    miriam: {gown: '#3f4fa8', stole: '#fff0d0', skin: '#c08050', hair: '#1c120c', style: 'bun', glasses: true, hold: 'scroll', size: 1.02},
    nuri: {gown: '#d9762a', stole: '#2fb0b4', skin: '#a86a3e', hair: '#17100c', style: 'curly', hold: 'rope', size: .76},
    orlov: {gown: '#2f3f6a', stole: Art.SCHOOL.probability, skin: '#f0cfae', hair: '#e8e4da', style: 'short', beard: '#e8e4da', long: true, hat: 'fur', glasses: true, hold: 'dice', size: 1.09},
    mikhail: {gown: '#7a5234', stole: '#f3e6d0', skin: '#e2b48c', hair: '#5a3a24', style: 'short', beard: '#5a3a24', hat: 'fur', hold: 'spear', wide: 1.2, size: 1.06},
    dunya: {gown: '#c8372d', stole: '#ffd84a', skin: '#f0c8a4', style: 'veil', wrap: '#ffd84a', apron: true, beads: true, hold: 'teapot', wide: 1.22},
    ayana: {gown: '#2f8a94', stole: '#f0b93a', skin: '#d9a273', hair: '#17100c', style: 'long', hat: 'fur', beads: true, hold: 'hoop', size: 1},
    petka: {gown: '#4a78b8', stole: '#f3e6d0', skin: '#f3d0b0', hair: '#c98a4e', style: 'short', hat: 'fur', hold: 'rope', size: .74},
    vrettos: {gown: '#f3efe4', stole: Art.SCHOOL.geometry, skin: '#d9a57c', hair: '#8d8a86', style: 'short', beard: '#8d8a86', glasses: true, hold: 'compass', size: 1.08},
    eleni: {gown: '#a8322a', stole: '#f6e6c0', skin: '#c99770', hair: '#2a1a12', style: 'veil', wrap: '#fbf8f1', hold: 'redbook', size: 1},
    stavros: {gown: '#2f5f8a', stole: '#f3ede0', skin: '#a8704a', style: 'cap', hair: '#c8d2d8', beard: '#e6e2d8', hold: 'rope', size: 1.02},
    irini: {gown: '#2b2b38', stole: '#7fb0d8', skin: '#cf9d76', style: 'wrap', wrap: '#2b2b38', apron: true, hold: 'ladle', wide: 1.25, size: .96},
    manolis: {gown: '#f0c43a', stole: '#1f6fc2', skin: '#c99770', hair: '#17100c', style: 'short', hold: 'staff', size: .76},
    aicha: {gown: '#24408a', stole: GOLD, skin: '#5b3520', hair: '#17100c', style: 'veil', wrap: '#f6e6c0', glasses: true, hold: 'scroll', size: 1.02},
    moussa: {gown: '#f0e6cc', stole: '#2f3f94', skin: '#4a2a1a', style: 'wrap', wrap: '#2f3f94', beard: '#d8d3c8', hold: 'rope', size: 1.06},
    fanta: {gown: '#d9622b', stole: '#ffd24a', skin: '#5b3520', style: 'wrap', wrap: '#ffd24a', beads: true, apron: true, hold: 'basket', wide: 1.2},
    sidi: {gown: '#f7f1df', stole: '#3f8f7a', skin: '#5b3520', hair: '#c8432f', style: 'cap', hold: 'slate', size: .74},
    marina: {gown: '#1f2f52', stole: GOLD, skin: '#9c6340', hair: '#4a1f14', style: 'long', hat: 'sun', hold: 'compass', size: 1.05},
    luzia: {gown: '#4a5a2c', stole: '#e0a63a', skin: '#5b3520', style: 'wrap', wrap: '#e0a63a', beads: true, hold: 'lantern', size: 1.03},
    josefa: {gown: '#a8562f', stole: '#fbf3e0', skin: '#4f2f1d', hair: '#cfc8bb', style: 'wrap', wrap: '#fbf3e0', apron: true, hold: 'ledger'},
    barao: {gown: '#1a1220', stole: '#a3172a', skin: '#e3dbe6', hair: '#e9e6ee', style: 'slick', moustache: true, hold: 'cane', size: 1.1},
    barao_pedra_morta: {gown: '#7a5a34', stole: '#f0e2bd', skin: '#dca482', hair: '#6a4a30', style: 'short', beard: '#6a4a30', hat: 'sun', hold: 'scroll', wide: 1.45, size: 1.05},
    diretor_crane: {gown: '#3d4a5c', stole: '#e2b04a', skin: '#f0c4aa', hair: '#c2703a', style: 'slick', moustache: true, hat: 'top', hold: 'redbook', size: 1.12},
    senador_montenor: {gown: '#f2ecdc', stole: '#1f7a4a', skin: '#d9a884', hair: '#b8b2a6', style: 'wild', moustache: true, glasses: true, hold: 'scroll', wide: 1.15, size: 1.04},
    guard0: {gown: '#6b4a2a', stole: '#e0a63a', skin: '#4a2a1a', hair: '#170e0a', style: 'short', beard: '#170e0a', hold: 'spear', size: 1.05},
    guard1: {gown: '#3f5b4a', stole: '#e0a63a', skin: '#5b3520', style: 'wrap', wrap: '#8c2433', hold: 'spear'},
    generosa: {gown: '#7a3f8a', stole: '#f0c060', skin: '#5b3520', hair: '#e6e1d6', style: 'bun', beads: true, hold: 'fan', wide: 1.2, size: .97},
    zebedeu: {gown: '#3f6f8a', stole: '#f4e7c3', skin: '#8a5434', hair: '#2a1a12', style: 'short', beard: '#2a1a12', hat: 'straw', hold: 'bucket', wide: 1.1, size: 1.04},
    pipa: {gown: '#e2612e', stole: '#ffe08a', skin: '#6b4226', hair: '#170e0a', style: 'curly', size: .72},
    filo: {gown: '#3f8f5a', stole: '#fbf6e6', skin: '#b97f58', style: 'wrap', wrap: '#e2557a', apron: true, hold: 'staff', size: .98},
    neighbour0: {gown: '#d9a24a', stole: '#fbf3e0', skin: '#5b3520', hair: '#170e0a', style: 'curly', size: .95},
    severino: {gown: '#2c4a7a', stole: '#e8c04a', skin: '#8a5434', hair: '#cfc8ba', style: 'short', beard: '#cfc8ba', hat: 'top', hold: 'ledger', wide: 1.15},
    conceicao: {gown: '#c8593a', stole: '#f4e7c3', skin: '#4f2d1c', style: 'wrap', wrap: '#2c7fa8', apron: true, beads: true, hold: 'rope'},
    bastiao: {gown: '#f0e6cc', stole: '#3f8f8a', skin: '#6b4226', hair: '#e6e1d6', style: 'short', beard: '#e6e1d6', hat: 'straw', hold: 'bucket', size: .98},
    anselmo: {gown: '#3a3f4a', stole: '#c8593a', skin: '#b97f58', hair: '#4a2a14', style: 'short', beard: '#4a2a14', hold: 'lantern', wide: 1.12, size: 1.05},
    neighbour1: {gown: '#4f7fa8', stole: '#f4e7c3', skin: '#b97f58', hair: '#4a2a14', style: 'short', hat: 'straw'},
    neighbour2: {gown: '#c2503f', stole: '#fbf3e0', skin: '#6b4226', style: 'wrap', wrap: '#ffd24a', apron: true, wide: 1.12},
    neighbour3: {gown: '#7f9a4a', stole: '#f4e7c3', skin: '#4a2a1a', hair: '#d8d3c8', style: 'short', beard: '#d8d3c8', size: .97},
    neighbour4: {gown: '#8a5aa0', stole: '#ffe9b0', skin: '#8a5434', hair: '#20130d', style: 'long', apron: true},
    neighbour5: {gown: '#f0c43a', stole: '#c2503f', skin: '#5b3520', hair: '#170e0a', style: 'curly', size: .68},
    captive0: {gown: '#cdbf9f', stole: '#a99a78', skin: '#4a2a1a', hair: '#d8d3c8', style: 'short', beard: '#d8d3c8'},
    captive1: {gown: '#5b7f8f', stole: '#a99a78', skin: '#b97f58', hair: '#4a2a14', style: 'short', beard: '#4a2a14'},
    captive2: {gown: '#b9a888', stole: '#a99a78', skin: '#5b3520', style: 'wrap', wrap: '#8f7a5a'},
    captive3: {gown: '#c7b48c', stole: '#a99a78', skin: '#6b4226', hair: '#170e0a', style: 'curly', size: .9},
    captive4: {gown: '#c9b48a', stole: '#a99a78', skin: '#4a2a1a', style: 'wrap', wrap: '#6f8f9a'},
    captive5: {gown: '#a8a07f', stole: '#8f8468', skin: '#5b3520', hair: '#170e0a', style: 'short', size: 1.04},
    captive6: {gown: '#d6c9a8', stole: '#a99a78', skin: '#6b4226', hair: '#170e0a', style: 'curly', size: .7}};
  const STUDENTS = {benedita: {skin: '#5b3520', hair: '#170e0a', curls: true}, tomas: {skin: '#b97f58', hair: '#4a2a14'}, raimundo: {skin: '#8a5434', hair: '#20130d', long: true}, savitri: {skin: '#8a5434', hair: '#14100e', long: true, bare: true, robe: '#a8323a', shawl: '#f2b632'}, wen: {skin: '#e0b48c', hair: '#15110f', pin: '#5fc0a0', robe: '#2f6f63', shawl: '#dfe6d2'}, kiku: {skin: '#ecc4a0', hair: '#14101a', long: true, pin: '#ff7a8f', robe: '#b83a5a', shawl: '#f6e3b0'}, layla: {skin: '#bd8558', hair: '#17100d', scarf: '#f4e9d0', robe: '#1f7f86', shawl: '#f0b83a'}, klara: {skin: '#f2c9ac', hair: '#c8924a', long: true, pin: '#fdf6e4', robe: '#4a5f9a', shawl: '#f1e4c8'}, josiah: {skin: '#5b3520', hair: '#170e0a', curls: true, robe: '#2f5f6a', shawl: '#f0dcae'}, caetano: {skin: '#c08a62', hair: '#6a3a1c', curls: true}};

  const HOLD = {
    redbook: () => [piece(box(.26, .34, .06), '#1f242e', [0, -.6, -.12], [.6, 0, 0]), piece(box(.22, .3, .065), '#fffdf4', [.01, -.595, -.125], [.6, 0, 0]), ...[0, 1, 2].map(i => piece(box(.13, .012, .07), '#d8262a', [-.01, -.52 - i * .07, -.135 + i * .02], [.6, 0, 0]))],
    mug: () => [piece(rod(.1, .11, .24, 10), '#8f9aa8', [0, -.66, -.1]), piece(ball(.1, 0), '#fffaf0', [0, -.53, -.1], [0, 0, 0], [1, .5, 1]), piece(new T.TorusGeometry(.07, .018, 4, 10), '#8f9aa8', [.13, -.66, -.1])],
    rope: () => [...[0, 1, 2].map(i => piece(new T.TorusGeometry(.17 - i * .015, .024, 5, 16), i % 2 ? '#d9b66a' : '#c9a45a', [0, -.72, -.1 - i * .045], [0, .2, 0])), ...[0, 1, 2, 3, 4].map(i => piece(ball(.035, 0), '#8a5a33', [Math.cos(i * 1.26) * .17, -.72 + Math.sin(i * 1.26) * .17, -.1]))],
    staff: c => [piece(rod(.025, .035, 1.9, 6), '#6b4423', [0, -.55, -.1]), piece(ball(.1), GOLD, [0, .45, -.1])],
    spear: () => [piece(rod(.022, .022, 2.3, 5), '#8a5a33', [0, -.35, -.1], [-.33, 0, 0]), piece(cone(.06, .34, 4), '#d7e2ea', [0, .84, -.52], [-.33, 0, 0], [1, 1, .4])],
    slate: () => [piece(box(.42, .34, .035), '#a8683a', [0, -.62, -.12], [.4, 0, 0]), piece(box(.36, .28, .045), '#26313a', [0, -.62, -.12], [.4, 0, 0]), piece(box(.2, .012, .05), '#ffffff', [-.03, -.57, -.14], [.4, 0, 0]), piece(box(.14, .012, .05), '#ffffff', [-.06, -.65, -.11], [.4, 0, 0])],
    notebook: () => [piece(box(.24, .32, .05), '#7a1626', [0, -.6, -.12], [.6, 0, 0]), piece(box(.2, .28, .055), '#fffdf4', [.01, -.595, -.125], [.6, 0, 0])],
    book: () => [piece(box(.3, .38, .09), '#b3261e', [0, -.62, -.12], [.5, 0, 0]), piece(box(.26, .34, .1), '#fffdf4', [.03, -.62, -.12], [.5, 0, 0])],
    ledger: () => [piece(box(.42, .5, .12), '#4a3020', [0, -.62, -.14], [.4, 0, 0]), piece(box(.38, .46, .13), '#f0e6cc', [.03, -.62, -.14], [.4, 0, 0])],
    compass: () => [-1, 1].map(s => piece(rod(.015, .02, .95, 5), GOLD, [s * .13, -.75, -.1], [0, 0, s * .28])).concat(piece(ball(.05), GOLD, [0, -.3, -.1])),
    dice: () => [piece(box(.15, .15, .15), '#fffdf4', [0, -.72, -.1], [.4, .5, .2]), piece(ball(.03, 0), '#b3261e', [0, -.7, -.2]), piece(box(.12, .12, .12), '#e2382a', [.12, -.62, -.12], [.1, .9, .5])],
    cane: () => [piece(rod(.02, .016, 1, 6), '#17131b', [0, -1, -.14], [-.12, 0, 0]), piece(ball(.06), '#e6e9f2', [0, -.52, -.2])],
    ladle: () => [piece(rod(.015, .015, .7, 5), '#c9d2dc', [0, -.7, -.12]), piece(ball(.09), '#c9d2dc', [0, -1.02, -.16], [0, 0, 0], [1, .6, 1])],
    rake: () => [piece(rod(.02, .02, 1.9, 5), '#a8683a', [0, -.3, -.1]), piece(box(.5, .05, .05), IRON, [0, .65, -.1]), ...[-2, -1, 0, 1, 2].map(i => piece(box(.03, .16, .03), IRON, [i * .1, .75, -.1]))],
    leaves: () => [0, 1, 2, 3].map(i => piece(box(.62, .022, .1), ['#d9b26a', '#c79b52', '#e3c284', '#b98a44'][i], [0, -.66 + i * .035, -.14], [0, .5 + (i - 1.5) * .13, 0])),
    oar: () => [piece(rod(.025, .025, 2.2, 5), '#a8683a', [0, -.2, -.1]), piece(box(.2, .55, .04), '#c98a4e', [0, 1.05, -.1])],
    scroll: () => [piece(rod(.045, .045, .5, 8), '#fff6dc', [0, -.64, -.12], [0, 0, PI / 2]), ...[-1, 1].map(s => piece(ball(.055, 0), '#b8322a', [s * .27, -.64, -.12])), piece(rod(.05, .05, .07, 8), '#b8322a', [0, -.64, -.12], [0, 0, PI / 2])],
    teapot: () => [piece(ball(.14), '#8f4a35', [0, -.72, -.14], [0, 0, 0], [1.15, .85, 1]), piece(cone(.03, .2, 5), '#8f4a35', [-.18, -.68, -.14], [0, 0, .9]), piece(ball(.035, 0), GOLD, [0, -.59, -.14]), piece(new T.TorusGeometry(.08, .018, 4, 10), '#5a2f22', [.17, -.7, -.14])],
    hoop: () => [piece(new T.TorusGeometry(.2, .018, 5, 18), '#c98a4e', [0, -.74, -.18], [.3, 0, 0]), piece(rod(.19, .19, .008, 16), '#fff6e8', [0, -.74, -.18], [PI / 2 + .3, 0, 0]), piece(ball(.06, 0), '#e2557a', [-.03, -.72, -.2]), piece(ball(.045, 0), '#ff9a4a', [.06, -.78, -.19])],
    basket: () => [piece(rod(.22, .15, .16, 10), '#b98a4e', [0, -.7, -.16]), piece(ball(.19), '#2a2320', [0, -.64, -.16], [0, 0, 0], [1, .4, 1])],
    fan: () => [0, 1, 2, 3, 4, 5, 6].map(i => piece(box(.07, .34, .012), i % 2 ? '#fff6e0' : '#c8402f', [Math.sin((i - 3) * .24) * .2, -.74 - Math.cos((i - 3) * .24) * .12, -.14], [0, 0, (i - 3) * .24 + PI])),
    mallet: () => [piece(rod(.025, .025, .8, 6), '#a8784a', [0, -.7, -.1]), piece(rod(.11, .11, .34, 9), '#c9a06a', [0, -1.08, -.1], [PI / 2, 0, 0])],
    bucket: () => [piece(rod(.17, .14, .24, 10), '#d9b27a', [0, -.86, -.1]), piece(rod(.174, .174, .03, 10), '#8a5a33', [0, -.8, -.1]), piece(rod(.15, .15, .02, 10), '#9fd8e8', [0, -.75, -.1]), piece(new T.TorusGeometry(.15, .012, 4, 10, PI), '#8a5a33', [0, -.74, -.1])],
    gohei: () => [piece(rod(.015, .018, .9, 5), '#d9b27a', [0, -.6, -.1]), ...[-1, 1].flatMap(s => [0, 1, 2].map(k => piece(box(.12, .12, .01), '#ffffff', [s * (.08 + (k % 2) * .05), -.28 - k * .1, -.11], [0, 0, s * .5])))],
    lantern: () => [piece(rod(.01, .01, .2, 4), IRON, [0, -.75, -.05]), piece(box(.2, .26, .2), '#ffdf8a', [0, -.98, -.05], [0, 0, 0], [1, 1, 1], true), piece(cone(.19, .14, 4), IRON, [0, -.78, -.05], [0, PI / 4, 0])]};

  /** Those of the last level, who can enchant: they carry a wand. The headmaster's is the staff. */
  const WIZARDS = ['lucas', 'joao_da_silva', 'helena_duarte', 'baltasar_couto', 'ines_vidal', 'otavio_reis', 'rosa_amaral', 'harrowgate', 'gu_yanshi', 'kuroda_genzo', 'delorme', 'von_stahl', 'thorne', 'ruy_falcao', 'vrettos', 'orlov', 'dray', 'barao', 'barao_pedra_morta', 'diretor_crane', 'senador_montenor', 'carolina', 'matheus', 'luis', 'marcos', 'pedro', 'sergio'];

  /** Somebody to talk to: update(dt, t, dx, dz, busy) breathes, looks at the hero when near, and lifts an arm when busy. */
  function person(id, student) {
    if (id === 'faisca') return salamander();
    if (student && !LOOKS[id]) { const b = Art.hero(Art.SCHOOL[student], STUDENTS[id]), u = b.update; b.update = (dt, t) => { u(dt, t, 0, 0, false, false); }; b.walk = (dt, t, speed) => { u(dt, t, speed, 0, false, false); }; return b; }
    const o = LOOKS[id] || {gown: '#6d5a4a', skin: '#8a5434', hair: '#20130d', style: 'short'}, b = {root: new T.Group(), skin: Art.skinOf()}, w = o.wide || 1, trim = o.stole || '#f4e7c3', dark = new T.Color(o.gown).multiplyScalar(.6).getStyle();
    const torso = Art.limb(b, [piece(rod(.22 * w, .46 * w, 1.12, 10), o.gown, [0, .58, 0]), piece(rod(.465 * w, .47 * w, .07, 10), trim, [0, .06, 0]), piece(rod(.25 * w, .23 * w, .36, 9), o.gown, [0, 1.24, 0]), piece(rod(.13, .25 * w, .1, 8), dark, [0, 1.42, 0]),
      ...[-1, 1].map(s => piece(box(.09, .78, .03), trim, [s * .12, 1.03, -.255 * w], [-.13, 0, s * .06])), ...(o.badge ? [piece(box(.3, .3, .03), GOLD, [0, 1.12, -.262], [-.1, 0, 0]), piece(box(.22, .22, .035), '#3f5f9a', [0, 1.12, -.268], [-.1, 0, 0]), piece(ball(.06, 0), '#fff6e8', [0, 1.13, -.285], [0, 0, 0], [1.2, 1, .4])] : []), ...(o.apron ? [piece(box(.42 * w, .8, .03), '#fffdf4', [0, .62, -.4 * w], [-.2, 0, 0]), piece(box(.26, .4, .03), '#fffdf4', [0, 1.14, -.27 * w])] : []), ...(o.beads ? wheel(9, .2, 0, 1.3).filter(p => p[1] < 1.36).map(([x, y], i) => piece(ball(.035, 0), i % 2 ? '#ffd24a' : '#e2382a', [x, y, -.27])) : [])]);
    const h = [piece(ball(.185), o.skin, [0, .17, 0]), piece(box(.04, .05, .02), '#1a0f0a', [-.07, .19, -.175]), piece(box(.04, .05, .02), '#1a0f0a', [.07, .19, -.175]), piece(cone(.03, .08, 4), o.skin, [0, .14, -.19], [-1.4, 0, 0])], S = o.hair;
    if (o.style === 'short' || o.style === 'slick') h.push(piece(ball(.195), S, [0, .23, .045], [0, 0, 0], [1.03, .85, 1]));
    if (o.style === 'bun') h.push(piece(ball(.195), S, [0, .23, .045], [0, 0, 0], [1.03, .85, 1]), piece(ball(.1), S, [0, .4, .1]));
    if (o.style === 'long') h.push(piece(ball(.2), S, [0, .23, .05], [0, 0, 0], [1.05, .88, 1]), piece(cone(.19, .75, 7), S, [0, -.08, .14], [PI, 0, 0], [1.1, 1, .55]));
    if (o.style === 'curly') for (let i = 0; i < 9; i++) h.push(piece(ball(.12, 0), S, [Math.cos(i * .7) * .16, .27 + (i % 3) * .06, .06 + Math.sin(i * .7) * .13]));
    if (o.style === 'wild') for (let i = 0; i < 8; i++) h.push(piece(cone(.07, .28, 4), S, [Math.cos(i * .8) * .15, .3, .05 + Math.sin(i * .8) * .13], [Math.sin(i * .8) * .9, 0, -Math.cos(i * .8) * .9]));
    if (o.style === 'bald') h.push(piece(ball(.19), S || '#2a1a12', [0, .15, .05], [0, 0, 0], [1.06, .5, .95]));
    if (o.style === 'wrap') h.push(piece(ball(.215), o.wrap, [0, .26, .03], [0, 0, 0], [1, .85, 1]), piece(ball(.11), o.wrap, [0, .47, .02]));
    if (o.tray) h.push(piece(rod(.5, .42, .1, 12), '#b98a4e', [0, .6, .02]), ...Array.from({length: 9}, (_, i) => piece(ball(.12, 0), ['#ff9a2e', '#ffd24a', '#e8412e'][i % 3], [Math.cos(i * 2.4) * .3 * Math.sqrt(i / 9), .72, .02 + Math.sin(i * 2.4) * .3 * Math.sqrt(i / 9)])));
    if (o.beard) h.push(piece(cone(.13, o.long ? .5 : .24, 7), o.beard, [0, o.long ? -.1 : .02, -.13], [PI + .1, 0, 0], [1, 1, .6]), piece(box(.2, .05, .05), o.beard, [0, .1, -.17]));
    if (o.moustache) h.push(...[-1, 1].map(s => piece(cone(.025, .14, 4), S, [s * .06, .1, -.19], [0, 0, s * 1.8])));
    if (o.glasses) h.push(...[-1, 1].map(s => piece(new T.TorusGeometry(.05, .012, 4, 10), GOLD, [s * .072, .19, -.19])), piece(box(.05, .012, .012), GOLD, [0, .2, -.195]));
    if (o.ears) h.push(...[-1, 1].map(s => piece(cone(.055, .32, 4), o.skin, [s * .28, .24, .02], [0, 0, -s * 1.15])));
    if (o.style === 'veil') h.push(piece(ball(.215), o.wrap, [0, .22, .045], [0, 0, 0], [1.04, 1.02, 1]), piece(cone(.27, .55, 9), o.wrap, [0, -.07, .07], [0, 0, 0], [1, 1, .85]));
    if (o.hat === 'forester') h.push(piece(rod(.27, .29, .03, 12), '#2f4a2c', [0, .33, .02]), piece(cone(.19, .3, 9), '#3a5a36', [0, .47, .02]), piece(rod(.185, .19, .05, 10), '#8a5a33', [0, .37, .02]), piece(cone(.03, .34, 4), '#e9e2d0', [.17, .52, .06], [.3, 0, -.4]));
    if (o.hat === 'fur') h.push(piece(rod(.235, .235, .15, 11), '#8a6a4e', [0, .3, .01]), piece(ball(.2), '#c8372d', [0, .38, .01], [0, 0, 0], [1, .6, 1]), ...[-1, 1].map(s => piece(ball(.08), '#8a6a4e', [s * .2, .16, .03], [0, 0, 0], [.6, 1.4, 1])));
    if (o.hat === 'fez') h.push(piece(rod(.13, .165, .24, 14), '#a8232c', [0, .42, .02]), piece(rod(.012, .012, .2, 4), '#17131b', [.1, .47, .1], [0, 0, .9]), piece(cone(.03, .14, 5), '#17131b', [.19, .39, .1]));
    if (o.style === 'cap') h.push(piece(rod(.185, .195, .13, 12), S, [0, .3, .02]));
    if (o.hat === 'cone') h.push(piece(cone(.44, .26, 14), '#d9c07a', [0, .42, .01]), piece(rod(.435, .44, .02, 14), '#b89a55', [0, .3, .01]));
    if (o.hat === 'official') h.push(piece(rod(.27, .22, .14, 14), '#1a1820', [0, .32, .01]), piece(cone(.21, .16, 12), '#c22b2b', [0, .45, .01]), piece(ball(.045, 0), '#dff2ff', [0, .56, .01]), piece(cone(.03, .4, 4), '#3f7a86', [0, .42, .26], [1.9, 0, 0]));
    if (o.hat === 'eboshi') h.push(piece(rod(.1, .17, .34, 9), '#17151d', [0, .46, .04], [.18, 0, 0], [1, 1, .75]), piece(rod(.2, .2, .04, 12), '#17151d', [0, .3, .01]));
    if (o.hat === 'pith') h.push(piece(ball(.25), '#f4ecd2', [0, .3, .02], [0, 0, 0], [1, .72, 1.1]), piece(rod(.3, .38, .05, 14), '#e9dfc0', [0, .27, .02], [0, 0, 0], [1, 1, 1.15]), piece(rod(.255, .26, .06, 12), '#8a5a33', [0, .32, .02]), piece(ball(.035, 0), GOLD, [0, .49, .02]));
    if (o.hat === 'top') h.push(piece(rod(.29, .29, .03, 14), '#15121a', [0, .33, 0]), piece(rod(.19, .18, .32, 12), '#15121a', [0, .5, 0]), piece(rod(.186, .186, .06, 12), trim, [0, .37, 0]));
    if (o.hat === 'straw' || o.hat === 'sun') h.push(piece(rod(o.hat === 'sun' ? .46 : .36, o.hat === 'sun' ? .5 : .37, .03, 14), '#ecd9a0', [0, .33, .02]), piece(rod(.17, .2, .16, 10), '#ecd9a0', [0, .41, .02]), piece(rod(.2, .205, .05, 10), o.hat === 'sun' ? '#1f41b4' : '#7a4826', [0, .36, .02]));
    const head = Art.limb(b, h, 0, 1.45, 0), arm = (s, more) => Art.limb(b, [piece(rod(.075, .14, .56), o.gown, [0, -.27, 0]), piece(rod(.145, .15, .05), trim, [0, -.55, 0]), piece(ball(.065), o.skin, [0, -.62, 0]), ...more], s * .27 * w, 1.36, 0);
    const armed = WIZARDS.includes(id), thing = HOLD[o.hold]?.() || [], left = arm(-1, armed && id !== 'lucas' ? thing : []), right = arm(1, !armed || id === 'lucas' ? thing : [piece(rod(.012, .022, .5, 5), '#4a2a14', [0, -.8, -.12], [.45, 0, 0]), piece(ball(.03, 0), GOLD, [0, -1.02, -.23])]);
    b.root.scale.setScalar(o.size || 1); b.root.add(Art.shadow(.6 * w));
    let turn = 0, lift = 0; const phase = id.length * 1.7 + id.charCodeAt(0);
    b.update = (dt, t, dx, dz, busy) => {
      const near = Math.hypot(dx, dz) < 9, want = near ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(-dx, -dz) - b.root.rotation.y), Math.cos(Math.atan2(-dx, -dz) - b.root.rotation.y)))) : .3 * Math.sin(t * .3 + phase);
      turn += (want - turn) * Math.min(1, dt * 5); lift += ((busy ? 1 : 0) - lift) * Math.min(1, dt * 4);
      head.rotation.set(Math.sin(t * .9 + phase) * .04, turn, 0); torso.scale.y = 1 + Math.sin(t * 1.7 + phase) * .008;
      right.rotation.set(.35 + lift * 2.2 + Math.sin(t * 1.1 + phase) * .06, 0, .16); left.rotation.set(.12 + lift * 1.2 + Math.sin(t * 1.3 + phase) * .05, 0, -.16);
    };
    return b;
  }
  function salamander() {
    const b = Art.beast({fur: '#ff7a2b', belly: '#ffd25e', long: 1.5, high: .34, wide: .2, snout: .2, eyes: '#fffbe0', ears: '#ff7a2b', hoof: '#c2410c', onBody: [0, 1, 2, 3, 4].map(i => piece(cone(.09, .34, 5), i % 2 ? '#ffb02e' : '#fff0a0', [0, .66, -.5 + i * .25], [.2, 0, 0], [1, 1, 1], true)), tail: [piece(cone(.12, 1.1, 6), '#ff5a1f', [0, 0, .5], [PI / 2 - .1, 0, 0]), piece(cone(.12, .4, 5), '#ffd24a', [0, .12, 1.050], [.3, 0, 0], [1, 1, 1], true)]}), u = b.update;
    b.root.add(Art.shadow(.7)); b.update = (dt, t) => u(dt, t, .3, 0); return b;
  }

  let sitting = false; // of the tribunal
  /** Where everybody stands: [x, z, looking towards x, z]. */
  function places(people) {
    const out = {}, put = (id, a, x, z, far = FAR) => { const p = at(a, x, z, far); out[id] = [...p, 0, 0]; };
    const heads = {algebra: 'carolina', analysis: 'matheus', geometry: 'luis', combinatorics: 'marcos', statistics: 'pedro', probability: 'sergio'};
    if (sitting) { // everybody comes to the tribunal: the board on the platform, the heads on one side, those who work here on the other
      const here = [27, 0]; for (const [id, z] of [['baltasar_couto', 0], ['lucas', 1.8], ['ines_vidal', -1.8], ['otavio_reis', 3.5], ['rosa_amaral', -3.5]]) out[id] = [37.7, z, ...here]; out.joao_da_silva = [33.2, 3.5, ...here]; out.helena_duarte = [33.2, -3.5, ...here];
      [[31, 4.4], [29.4, 4.5], [27.6, 4.9], [25.8, 5.5], [24, 6.2], [22.3, 7]].forEach(([x, z], i) => { out[heads[ORDER[i]]] = [x, -z, ...here]; }); ['celia', 'damiao', 'orvalho', 'neblina', 'faisca', 'benedita', 'tomas'].forEach((id, i) => { const [x, z] = [[31, 4.6], [29.4, 4.6], [28, 4.8], [26.7, 5.1], [25.2, 5.6], [23.6, 6.3], [22.2, 7.1]][i]; out[id] = [x, z, ...here]; }); return out;
    }
    for (const p of people) if (p.hall) put(p.id, angle(ORDER.indexOf(p.field)), 4.2, -11.4);
    for (const f of ORDER) put(heads[f], angle(ORDER.indexOf(f)), -5.6, -12.2);
    put('lucas', 0, 1.2, -4.2, 41); put('celia', PI / 3, 2.6, -2.6, 40); put('faisca', PI / 3, -.6, -2.3, 40); put('neblina', 2 * PI / 3, 1.4, -2.6, 40); put('orvalho', 5 * PI / 3, 1.2, -3, 40); put('damiao', PI, 3.6, -13, 43);
    out.jacira = [-36.8, 4, -34, 0]; out.caetano = [-35.6, -4.2, -33, 0];
    return out;
  }

  return {build, person, look, LOOKS, paint, disc, line, ARENA, FAR, ORDER};
})();
