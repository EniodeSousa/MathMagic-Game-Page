// What every land abroad needs again and again: walls that stop people, signs, trees by the hundred, a duel ring, a cellar, and what falls when the machine is broken.
// The side journeys (africa.js and after) are built with it. 1 unit is 1 metre.
const Kit = (() => {
  const T = THREE, PI = Math.PI, {piece, join, box, ball, rod} = Art, {paint} = School;
  const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const flat = (color, opacity = 0) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide});
  const sign = (text, back, ink, size) => (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${size}px Georgia, serif`; text.forEach((s, i) => g.fillText(s, w / 2, h * (i + .5 + .12) / (text.length + .24), w - 24)); };
  /** A building site: `height(x, z)` is its ground, `seed` its luck. */
  function site(height, seed) {
    const group = new T.Group(), out = new T.Group(), hall = new T.Group(), solids = [], r = Art.random(seed), pieces = [], lit = [], plants = []; group.add(out, hall);
    const add = (...p) => { for (const o of p) (o.glow ? lit : pieces).push(o); };
    const put = (list, x, z, turn = 0, y = height(x, z)) => { const m = new T.Matrix4().makeRotationY(turn).setPosition(x, y, z); for (const [some, to] of [[list.filter(p => !p.glow), pieces], [list.filter(p => p.glow), lit]]) if (some.length) { const g = join(some); g.applyMatrix4(m); to.push(piece(g, null)); } };
    const wallOf = (x0, z0, x1, z1, thick = .5) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .9)); for (let i = 0; i <= n; i++) solids.push({x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, r: thick}); };
    const roomOf = (x0, z0, x1, z1, t) => { wallOf(x0, z0, x1, z0, t); wallOf(x1, z0, x1, z1, t); wallOf(x1, z1, x0, z1, t); wallOf(x0, z1, x0, z0, t); };
    const board = (w, h, x, y, z, turn, draw, to = out, dots = 90) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({map: paint(Math.round(w * dots), Math.round(h * dots), draw)})); m.position.set(x, y, z); m.rotation.y = turn; to.add(m); return m; };
    /** Everything that was put or added so far becomes two meshes. */
    const pour = (to = out) => { if (pieces.length) to.add(new T.Mesh(join(pieces), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))); if (lit.length) to.add(new T.Mesh(join(lit), new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}))); pieces.length = lit.length = 0; };
    const leafy = new T.MeshLambertMaterial({vertexColors: true}), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color();
    /** The same thing at many places, [x, z, size]; those marked `fewer` thin out on slow devices. */
    const many = (geo, spots, colors, fewer) => { if (!spots.length) return; const m = new T.InstancedMesh(geo, leafy, spots.length); spots.forEach((s, i) => { M.compose(new T.Vector3(s[0], height(s[0], s[1]) - .08, s[1]), Q.setFromEuler(new T.Euler(0, i * 1.7, 0)), new T.Vector3(s[2], s[2], s[2])); m.setMatrixAt(i, M); m.setColorAt(i, C.set(colors[i % colors.length])); }); m.frustumCulled = false; out.add(m); if (fewer) plants.push(m); };
    /** Up to n places in the areas [x0, z0, x1, z1] where free(x, z, d) says there is room, d apart. */
    const wood = (n, a, b, areas, d, solid, free) => { const list = []; for (let tries = 0; list.length < n && tries < n * 40; tries++) { const [x0, z0, x1, z1] = areas[Math.floor(r(0, areas.length - .001))], x = r(x0, x1), z = r(z0, z1); if (solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + d) || !free(x, z, d) || list.some(o => near(o, [x, z]) < d)) continue; const k = r(a, b); list.push([x, z, k]); if (solid) solids.push({x, z, r: solid * k}); } return list; };
    /** The coloured ground: `paintOf(color, x, z, h)` says what grows there. */
    const terrain = (w, d, n, m, x0, z0, paintOf) => { const g = new T.PlaneGeometry(w, d, n, m); g.rotateX(-PI / 2); g.translate(x0, 0, z0); const p = g.attributes.position, col = [], c = new T.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h); paintOf(c, x, z, h); col.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const mesh = new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true, flatShading: true})); out.add(mesh); return mesh; };
    const dome = draw => { const s = new T.Mesh(new T.SphereGeometry(230, 32, 24), new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: false, map: paint(2048, 1024, draw)})); s.renderOrder = -4; out.add(s); return s; };
    /** The ring of a duel: a floor with something drawn on it, and a fence of light while it lasts. */
    const court = (x, z, y, color, draw) => {
      const floor = new T.Mesh(new T.CircleGeometry(School.ARENA + 1, 64), new T.MeshLambertMaterial({map: paint(1024, 1024, draw)})), ring = new T.Mesh(new T.RingGeometry(School.ARENA - .15, School.ARENA + .25, 64), flat(color)), fence = new T.Mesh(new T.CylinderGeometry(School.ARENA + .1, School.ARENA + .1, 2.4, 48, 1, true), flat(color)); floor.rotation.x = ring.rotation.x = -PI / 2; floor.position.set(x, y, z); ring.position.set(x, y + .06, z); fence.position.set(x, y + 1.15, z); out.add(floor, ring, fence); let burning = false;
      return {x, z, a: 0, light(on) { burning = on; }, glow(t) { ring.material.opacity += ((burning ? .85 + .15 * Math.sin(t * 5) : 0) - ring.material.opacity) * .1; fence.material.opacity += ((burning ? .1 + .04 * Math.sin(t * 3) : 0) - fence.material.opacity) * .1; ring.visible = ring.material.opacity > .01; fence.visible = fence.material.opacity > .01; }}; };
    /** The bare cellar from x0 to x1, hz wide to each side: floor, walls and ceiling, each a canvas. */
    const cellar = (x0, x1, hz, top, floor, wall, ceiling) => { const mid = (x0 + x1) / 2, len = x1 - x0, wide = (w, h, map, x, y, z, turn) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({map, side: T.DoubleSide})); m.position.set(x, y, z); m.rotation.set(...turn); hall.add(m); }; wide(len, 2 * hz, floor, mid, 0, 0, [-PI / 2, 0, 0]); for (const s of [-1, 1]) wide(len, top, wall, mid, top / 2, s * (hz + .1), [0, s > 0 ? PI : 0, 0]); wide(2 * hz + .2, top, wall, x1, top / 2, 0, [0, -PI / 2, 0]); wide(len, 2 * hz, ceiling, mid, top, 0, [PI / 2, 0, 0]); };
    return {group, out, hall, solids, r, add, put, wallOf, roomOf, board, pour, many, wood, terrain, dome, court, cellar, thin() { for (const m of plants) m.count = Math.ceil(m.count * .5); }};
  }
  /** A place where a creature may appear: somewhere in one of the areas, and not inside anything. */
  const spotIn = (areas, solids) => () => { for (;;) { const [x0, z0, x1, z1] = areas[Math.floor(Math.random() * areas.length)], x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0); if (!solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 1)) return [x, z]; } };
  /** The body of a professor who floats a little while duelling. */
  const duellist = id => { const p = School.person(id), b = {root: new T.Group(), skin: p.skin, radius: .45}; b.root.add(p.root); b.update = (dt, t, speed, wind) => { p.update(dt, t, 0, 0, wind > 0); p.root.position.y = .03 + .04 * Math.sin(t * 1.6); p.root.rotation.x = -.06 * Math.min(1, speed / 3); }; return b; };
  /** People at work along a wall, asleep with their eyes open: [x, z, which way] each, and a thread of light above every head. */
  function workers(spots, coats, hairs, skins, at = () => []) {
    const g = new T.Group(), list = [], shine = []; spots.forEach(([x, z, s], i) => { const h = hairs[i % hairs.length], c = coats[i % coats.length]; list.push(piece(Art.cone(.34, 1.05, 7), c, [x, 1.05, z]), piece(ball(.17), skins[i % skins.length], [x, 1.66, z - s * .08]), piece(ball(.185), h, [x, 1.73, z], [0, 0, 0], [1.03, .9, 1]), ...[-1, 1].map(k => piece(rod(.045, .055, .62, 5), c, [x + k * .16, 1.28, z - s * .4], [s * -1.25, 0, 0])), ...at(x, z, s, i)); shine.push(piece(rod(.013, .013, 2.7, 4), '#ffd27a', [x, 3.1, z], [0, 0, 0], [1, 1, 1], true), piece(ball(.045, 0), '#fff2cf', [x, 1.94, z], [0, 0, 0], [1, 1, 1], true)); });
    g.add(new T.Mesh(join(list), new T.MeshLambertMaterial({vertexColors: true})), new T.Mesh(join(shine), new T.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .75}))); return g;
  }
  return {smooth, near, flat, sign, site, spotIn, duellist, workers, box};
})();
