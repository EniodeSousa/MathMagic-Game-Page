// Everything that is seen in the world: the jungle, the student, the creatures. All of it is built here, with no files.
// 1 unit is 1 metre; the trail runs along x.
const Art = (() => {
  const T = THREE, PI = Math.PI;
  const ELEMENT = {arcane: '#d763ff', fire: '#ff6a2b', frost: '#8fd8ff', wind: '#86ecb9', lightning: '#6f8cff', earth: '#b0733a', void: '#8a4bd0', light: '#ffe38c', '': '#ffffff'};
  const SCHOOL = {algebra: '#8a3ff0', geometry: '#2f8cff', analysis: '#ff5a2a', probability: '#f2c21a', combinatorics: '#23c55e', statistics: '#19c3c9'};

  function random(seed) { let s = seed >>> 0; return (a = 0, b = 1) => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296); }; }

  // ---------------------------------------------------------------- pieces
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const ball = (r, n = 1) => new T.IcosahedronGeometry(r, n);
  const rod = (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n);
  const cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
  /** One coloured piece; glow pieces ignore the light. */
  const piece = (geo, color, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], glow = false) => ({geo, color, at, turn, size, glow});

  /** Joins pieces into one flat-shaded geometry with a colour per corner. A piece without a colour was joined before and keeps its own. */
  function join(pieces) {
    const pos = [], nor = [], col = [], m = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
    for (const p of pieces) {
      let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      m.compose(new T.Vector3(...p.at), q.setFromEuler(new T.Euler(...p.turn)), new T.Vector3(...p.size));
      g.applyMatrix4(m);
      g.computeVertexNormals();
      if (p.color) c.set(p.color);
      const a = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
      if (p.color) for (let i = 0; i < a.length / 3; i++) col.push(c.r, c.g, c.b); else for (const v of g.attributes.color.array) col.push(v);
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return out;
  }

  const steps = new T.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
  steps.needsUpdate = true;
  const glowing = new T.MeshBasicMaterial({vertexColors: true, fog: false});
  const skinOf = () => new T.MeshToonMaterial({vertexColors: true, gradientMap: steps});

  /** A movable part of a body: turns around (x, y, z). */
  function limb(body, pieces, x = 0, y = 0, z = 0) {
    const g = new T.Group(), lit = pieces.filter(p => !p.glow), hot = pieces.filter(p => p.glow);
    if (lit.length) g.add(new T.Mesh(join(lit), body.skin));
    if (hot.length) g.add(new T.Mesh(join(hot), glowing));
    g.position.set(x, y, z);
    body.root.add(g);
    return g;
  }

  const shadeTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
    g.addColorStop(0, 'rgba(8,6,24,.62)'); g.addColorStop(1, 'rgba(8,6,24,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  function shadow(r) {
    const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({map: shadeTex, transparent: true, depthWrite: false}));
    m.rotation.x = -PI / 2; m.position.y = .04; m.renderOrder = 1;
    return m;
  }

  // ---------------------------------------------------------------- the student
  function hero(color, look = {}) {
    const body = {root: new T.Group(), skin: skinOf()};
    const robe = look.robe || new T.Color(color).multiplyScalar(.62).getStyle(), dark = look.shawl || new T.Color(color).multiplyScalar(.34).getStyle(), skin = look.skin || '#8a5434', hair = look.hair || '#20130d', trim = '#f4e7c3';
    const torso = limb(body, [
      piece(rod(.2, .27, .55), robe, [0, 1.12, 0]), piece(rod(.27, .44, .62, 9), robe, [0, .58, 0]), piece(rod(.445, .45, .06, 9), trim, [0, .29, 0]),
      piece(box(.06, .5, .02), trim, [0, 1.13, -.235], [-.12, 0, 0]), piece(rod(.21, .215, .06), '#3b2314', [0, .87, 0], [0, 0, 0], [1.24, 1, 1.24]),
      piece(box(.2, .24, .09), '#6d3f1f', [-.3, .82, .02], [0, .4, .1])]);
    const cape = limb(body, [piece(box(.5, 1.0, .03), dark, [0, -.5, .02]), piece(box(.36, .3, .035), dark, [0, -.1, .02])], 0, 1.38, .2);
    const head = limb(body, [
      piece(ball(.185), skin, [0, .17, 0]), piece(ball(.19), hair, [0, .22, .06], [0, 0, 0], [1.02, .9, .95]), ...(look.long ? [piece(cone(.17, .62, 6), hair, [0, -.05, .13], [PI, 0, 0], [1, 1, .6])] : []), ...(look.curls ? [-1, 0, 1].map(i => piece(ball(.13, 0), hair, [i * .14, .16, .13])) : []),
      piece(box(.035, .045, .02), '#1a0f0a', [-.07, .17, -.175]), piece(box(.035, .045, .02), '#1a0f0a', [.07, .17, -.175]),
      ...(look.face ? [...[-1, 1].flatMap(s => [piece(box(.066, .05, .012), '#fff', [s * .07, .17, -.172]), piece(box(.07, .014, .02), hair, [s * .072, .215, -.172], [0, 0, s * -.12]), piece(box(.042, .015, .03), '#7a2f2a', [s * .019, .077, -.168], [0, 0, s * .3])]), piece(ball(.024), skin, [0, .128, -.19])] : []), // close by, more of the face shows
      ...(look.scarf ? [piece(ball(.212), look.scarf, [0, .22, .045], [0, 0, 0], [1.04, 1.02, 1]), piece(cone(.27, .5, 9), look.scarf, [0, -.06, .06], [0, 0, 0], [1, 1, .85]), piece(box(.3, .035, .06), look.shawl || trim, [0, .33, -.13], [.3, 0, 0])] : look.pin ? [piece(ball(.1), hair, [0, .43, .04]), piece(rod(.013, .013, .4, 5), look.pin, [0, .43, .04], [0, 0, PI / 2 - .2]), piece(ball(.03, 0), look.pin, [.2, .47, .04])] : look.bare ? [piece(ball(.11), hair, [0, .26, .2]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => piece(ball(.02, 0), '#fffdf0', [Math.cos(i * .39) * .105, .27 + Math.sin(i * .39) * .105, .235])), piece(ball(.014, 0), '#e2382a', [0, .235, -.184])] : [
      piece(rod(.42, .42, .035, 12), dark, [0, .3, 0], [.06, 0, 0]), piece(cone(.23, .5, 9), robe, [0, .55, .02], [.12, 0, 0]), piece(cone(.12, .24, 7), robe, [0, .82, .12], [.7, 0, 0]),
      piece(rod(.236, .24, .06, 9), trim, [0, .34, 0], [.06, 0, 0])])], 0, 1.42, 0);
    const arm = s => limb(body, [piece(rod(.07, .12, .42), robe, [0, -.2, 0]), piece(ball(.065), skin, [0, -.45, 0])], s * .27, 1.34, 0);
    const left = arm(-1), right = arm(1);
    // the grimoire floats open at the left hand; its spells rise from the pages into the hands
    const book = new T.Group(), half = s => [piece(box(.3, .025, .42), dark, [s * .15, 0, 0], [0, 0, s * .16]), piece(box(.27, .05, .37), '#fffaf0', [s * .14, .035, 0], [0, 0, s * .16]), ...[-2, -1, 0, 1, 2].map(i => piece(box(.19 - (i === 2 ? .07 : 0), .006, .014), robe, [s * .142, .064, i * .058], [0, 0, s * .16]))];
    book.add(new T.Mesh(join([...half(-1), ...half(1), piece(box(.05, .03, .43), '#e8b830', [0, -.012, 0])]), body.skin));
    const leaf = new T.Group(); leaf.add(new T.Mesh(join([piece(box(.26, .006, .36), '#fffaf0', [.13, 0, 0])]), body.skin)); leaf.position.y = .05; book.add(leaf);
    const light = () => new T.Sprite(new T.SpriteMaterial({map: dotTex, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending}));
    const shine = light(), rising = [light(), light(), light()], palms = [light(), light()]; shine.position.y = .12; book.add(shine); body.root.add(book);
    [left, right].forEach((a, i) => { palms[i].position.set(0, -.5, -.05); a.add(palms[i]); });
    // a wand is for those who can enchant one
    const wand = new T.Mesh(join([piece(rod(.012, .022, .46, 5), '#5a3517', [0, -.5, -.24], [PI / 2, 0, 0]), piece(ball(.03, 0), '#f2c21a', [0, -.5, -.48])]), body.skin); wand.visible = false; right.add(wand); body.armed = on => { wand.visible = on; };
    const from = new T.Vector3(-.52, 1.16, -.34), hands = new T.Vector3(0, 1.32, -.62);
    const leg = s => limb(body, [piece(rod(.075, .07, .4), '#2b2036', [0, -.18, 0]), piece(box(.13, .1, .25), '#2a1710', [0, -.4, -.04])], s * .12, .44, 0);
    const l1 = leg(-1), l2 = leg(1);
    const ward = new T.Mesh(new T.IcosahedronGeometry(1.15, 1), new T.MeshBasicMaterial({color: '#9fd4ff', transparent: true, opacity: .22, wireframe: false, depthWrite: false, blending: T.AdditiveBlending}));
    ward.position.y = .95; ward.visible = false; body.root.add(ward);
    const rim = new T.Mesh(ward.geometry, new T.MeshBasicMaterial({color: '#d8efff', wireframe: true, transparent: true, opacity: .5})); ward.add(rim);
    body.root.add(shadow(.6));
    let gait = 0, cast = 0, jab = 0, fist = 1;
    /** A spell of this colour leaves the book; it is in the hands after about a seventh of a second. */
    body.cast = c => { cast = 1; for (const s of [shine, ...rising, ...palms]) s.material.color.set(c || color); };
    /** Left, right, left, and then both feet into it. */
    body.punch = step => { jab = 1; fist = step % 2 ? 1 : -1; };
    body.update = (dt, t, speed, roll, warded, reeling, up) => {
      gait += dt * (4 + speed * 1.5);
      const k = Math.min(1, speed / 5), s = Math.sin(gait) * k;
      cast = Math.max(0, cast - dt * 2.2);
      l1.rotation.set(body.sit ? .55 : s * .9, 0, body.sit ? -.8 : 0); l2.rotation.set(body.sit ? .55 : -s * .9, 0, body.sit ? .8 : 0); // astride, or walking
      const lift = Math.min(1, cast * 1.7), age = (1 - cast) / 2.2;
      left.rotation.set(.75 + (1.5 - .75) * lift - s * .12, 0, -.3 + .55 * lift);
      right.rotation.set((.2 + s * (body.sit ? .12 : .6)) * (1 - lift) + 1.5 * lift, 0, .14 - .4 * lift);
      jab = Math.max(0, jab - dt * 3); const hit = jab > 0 ? Math.sin(Math.min(1, (1 - jab) * 2.1) * PI * .5) * Math.min(1, jab * 2.6) : 0; for (const [a, s_] of [[left, -1], [right, 1]]) { const mine = s_ === fist; a.scale.y = 1 + (mine ? .5 * hit : 0); a.position.z = mine ? -.18 * hit : 0; if (hit) a.rotation.set(a.rotation.x + ((mine ? 1.62 : 1.9) - a.rotation.x) * hit, 0, a.rotation.z + ((mine ? -s_ * .16 : s_ * .1) - a.rotation.z) * hit); }
      book.position.set(from.x, from.y + Math.sin(t * 2.1) * .035 + (roll > 0 ? -.25 : 0), from.z); book.rotation.set(.62 + Math.sin(t * 1.4) * .04, .28, Math.sin(t * 1.7) * .05);
      leaf.rotation.z = cast > 0 ? .16 + Math.min(1, age / .26) * (PI - .32) : .16; leaf.visible = cast > .1;
      shine.scale.setScalar(.34 + Math.sin(t * 3) * .04 + cast * .75); shine.material.opacity = .45 + cast * .55;
      rising.forEach((m, i) => { const q = (age + .05 - i * .03) / .15; m.visible = cast > 0 && q > 0 && q < 1; if (m.visible) { m.position.lerpVectors(from, hands, q); m.position.y += Math.sin(q * PI) * .28; m.scale.setScalar(.42 - i * .09); } });
      for (const m of palms) { m.visible = cast > 0 && age > .08; m.scale.setScalar(.75 * cast + .1); }
      torso.rotation.set(-.12 * k - .14 * hit, .4 * fist * hit, 0); cape.rotation.x = .1 + .55 * k + Math.sin(t * 5) * .04 * (1 + k); head.rotation.x = -.05 * k + (reeling ? Math.sin(t * 9) * .2 : 0); head.rotation.z = reeling ? Math.sin(t * 7) * .25 : 0;
      const spin = roll > 0 ? (1 - roll) * -PI * 2 : 0;
      inner.rotation.x = spin; inner.position.y = roll > 0 ? .62 : 0; tumble.position.y = roll > 0 ? -.62 : body.sit ? 0 : Math.abs(Math.sin(gait)) * .05 * k;
      ward.visible = warded; if (warded) ward.rotation.y = t * .6;
      body.skin.emissive.set(reeling ? '#5a0d05' : '#000');
    };
    // everything but the shadow and the ward tumbles in a roll
    const inner = new T.Group(), tumble = new T.Group();
    for (const p of [torso, cape, head, left, right, l1, l2]) tumble.add(p);
    inner.add(tumble); body.root.add(inner);
    return body;
  }

  // ---------------------------------------------------------------- creatures
  const eyes = (c, y, z, gap = .07, r = .028) => [piece(ball(r, 0), c, [-gap, y, z], [0, 0, 0], [1, 1, 1], true), piece(ball(r, 0), c, [gap, y, z], [0, 0, 0], [1, 1, 1], true)];

  function biped(o) {
    const b = {root: new T.Group(), skin: skinOf(), radius: .4 * (o.fat || 1)}, w = o.fat || 1, thin = o.thin ? .6 : 1;
    const torso = limb(b, [
      ...(o.robe ? [piece(rod(.2 * w, .46 * w, 1.05, 8), o.cloth, [0, .6, 0])] : [piece(rod(.2 * w * thin, .24 * w * thin, .3), o.pants || o.cloth, [0, .82, 0])]),
      piece(rod(.27 * w * thin, .2 * w * thin, .5, 8), o.shirt || o.cloth, [0, 1.15, 0]), ...(o.onBody || [])]);
    const head = limb(b, o.head || [piece(ball(.19 * (o.big || 1)), o.skin, [0, .16, 0]), ...eyes(o.eyes || '#fff2b0', .18, -.165), ...(o.onHead || [])], 0, 1.42, 0);
    const arm = s => limb(b, [piece(rod(.055 * w, .065 * w, .62 * (o.reach || 1)), o.sleeve || o.skin, [0, -.3 * (o.reach || 1), 0]), piece(ball(.075 * w), o.skin, [0, -.64 * (o.reach || 1), 0]),
      ...(o.claws ? [-.05, 0, .05].map(x => piece(cone(.02, .2, 4), o.claws, [x, -.78 * (o.reach || 1), -.03], [PI + .3, 0, 0])) : []), ...(s > 0 ? o.inHand || [] : [])], s * .3 * w * (thin < 1 ? .75 : 1), 1.34, 0);
    const a1 = arm(-1), a2 = arm(1);
    const leg = (s, x) => limb(b, [piece(rod(.09 * w * thin, .075 * w * thin, .72), o.pants || o.skin, [0, -.34, 0]), piece(box(.15 * w, .09, .27 * w), o.boots || o.skin, [0, -.7, o.feet ?? -.05])], x, .74, 0);
    const legs = o.robe ? [] : o.oneLeg ? [leg(0, 0)] : [leg(-1, -.14 * w), leg(1, .14 * w)];
    let g = 0;
    b.update = (dt, t, speed, wind) => {
      g += dt * (2 + speed * 1.7);
      const k = Math.min(1, speed / 3), s = Math.sin(g) * k;
      if (o.oneLeg) { b.root.children[0].position.y = 0; legs[0].rotation.x = Math.sin(g * 1.3) * .35 * k; lift.position.y = Math.abs(Math.sin(g * 1.3)) * .45 * k; }
      else if (legs.length) { legs[0].rotation.x = s * .8; legs[1].rotation.x = -s * .8; }
      const raise = wind > 0 ? 2.6 * Math.min(1, wind * 1.5) : 0;
      a1.rotation.set(-s * .7 + raise * (o.both ? 1 : .25), 0, -.12 - (o.robe ? .2 : 0)); a2.rotation.set(s * .7 + raise, 0, .12 + (o.robe ? .2 : 0));
      torso.rotation.x = -(o.hunch || 0) - .1 * k; head.rotation.x = .04 * Math.sin(t * 2); head.position.z = -(o.hunch || 0) * 1.1;
      if (o.also) o.also(b, t, k);
    };
    const lift = new T.Group(); for (const c of [...b.root.children]) lift.add(c); b.root.add(lift);
    return b;
  }

  function beast(o) {
    const L = o.long || 1.2, H = o.high || .85, W = o.wide || .3;
    const b = {root: new T.Group(), skin: skinOf(), radius: .45 * (o.wide ? o.wide / .3 : 1)};
    const trunk = limb(b, [
      piece(ball(W), o.fur, [0, H, L * .2], [0, 0, 0], [1, .95, L * 1.5]), piece(ball(W * 1.12), o.fur, [0, H + .06, -L * .3], [0, 0, 0], [1, 1.1, 1.25]),
      piece(ball(W * .8), o.belly || o.fur, [0, H - .13, 0], [0, 0, 0], [.95, .8, L * 1.7]), ...(o.onBody || [])]);
    const neck = limb(b, o.head || [
      piece(rod(W * .5, W * .72, .5), o.fur, [0, .12, -.08], [-.7, 0, 0]), piece(ball(W * .72), o.fur, [0, .3, -.32], [0, 0, 0], [.95, .95, 1.1]),
      piece(cone(W * .42, (o.snout || .35) * 1.3, 6), o.snoutColor || o.fur, [0, .25, -.36 - (o.snout || .35) * .75], [-PI / 2 - (o.droop || 0), 0, 0]),
      ...[-1, 1].map(s => piece(cone(.07, .22, 4), o.ears || o.fur, [s * W * .45, .53, -.24], [.2, 0, -s * .25])), ...eyes(o.eyes || '#ffd84a', .36, -.32 - W * .62, W * .34, .035), ...(o.onHead || [])], 0, H + .12, -L * .42);
    const tail = limb(b, o.tail || [piece(cone(.07, .7, 5), o.fur, [0, 0, .3], [PI / 2 - .5, 0, 0])], 0, H + .08, L * .6);
    const leg = (x, z) => limb(b, [piece(rod(.085 * (W / .3), .055 * (W / .3), H * .95, 6), o.legs || o.fur, [0, -H * .42, 0]), piece(box(.13, .08, .18), o.hoof || '#1c1418', [0, -H * .9, -.03])], x, H * .93, z);
    const f1 = leg(-W * .62, -L * .34), f2 = leg(W * .62, -L * .34), r1 = leg(-W * .62, L * .42), r2 = leg(W * .62, L * .42);
    let g = 0;
    b.update = (dt, t, speed, wind) => {
      g += dt * (2 + speed * 1.6);
      const k = Math.min(1, speed / 4), s = Math.sin(g) * k * .85;
      f1.rotation.x = s; r2.rotation.x = s; f2.rotation.x = -s; r1.rotation.x = -s;
      const rear = wind > 0 ? .4 * Math.min(1, wind * 1.6) : 0;
      trunk.rotation.x = rear; neck.rotation.x = rear * 1.2 + Math.sin(t * 2) * .05; neck.position.y = H + .12 + rear * L * .35; f1.position.y = f2.position.y = H * .93 + rear * .4;
      tail.rotation.y = Math.sin(t * 4) * .4;
      if (o.also) o.also(b, t, k);
    };
    return b;
  }

  /** The head leads and the coils follow it over the ground. */
  function serpent(o) {
    const n = o.count || 13, r = o.thick || .3;
    const b = {root: new T.Group(), skin: skinOf(), radius: r * 1.5, coils: [], loose: new T.Group()};
    const head = limb(b, [
      piece(ball(r * 1.25), o.scale, [0, r * 1.6, -.1], [0, 0, 0], [1, .72, 1.45]), piece(ball(r * .95), o.belly, [0, r * 1.15, -.14], [0, 0, 0], [1, .5, 1.45]),
      ...eyes(o.eyes || '#ffe24a', r * 2.05, -r * 1.35, r * .62, r * .2), ...[-1, 1].map(s => piece(cone(r * .12, r * .7, 4), '#fff6dc', [s * r * .45, r * .95, -r * 1.75], [PI, 0, 0])),
      ...(o.onHead || [])]);
    const mesh = [0, 1].map(i => join([piece(ball(1), i ? o.stripe || o.scale : o.scale, [0, 0, 0]), piece(ball(.86), o.belly, [0, -.22, 0]), ...(o.flame ? [piece(cone(.4, 1.3, 5), '#ffb02e', [0, 1.05, 0], [0, 0, 0], [1, 1, 1])] : [])]));
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(mesh[i % 2], b.skin), size = r * (.55 + .6 * Math.sin(PI * (i + 3) / (n + 3)));
      m.scale.setScalar(size); m.userData.size = size;
      b.coils.push(m); b.loose.add(m);
    }
    const at = [];
    b.update = (dt, t, speed, wind, world, ground) => {
      const neck = o.neck || 0, lift = neck ? neck * (wind > .82 ? Math.max(.1, 1 - (wind - .82) * 5) : 1 + wind * .55) + Math.sin(t * .9) * .15 * neck : wind > 0 ? Math.min(1, wind * 1.6) * r * 2.6 : 0, low = world.sink || 0;
      head.position.y = lift + Math.sin(t * 2) * .05; head.rotation.x = neck ? -.12 - wind * .3 : lift * .15; if (neck) head.rotation.z = Math.sin(t * .7) * .1;
      if (!at.length) for (let i = 0; i < n; i++) at.push({x: world.x + Math.sin(world.yaw) * (i + 1) * r, z: world.z + Math.cos(world.yaw) * (i + 1) * r});
      let px = world.x, pz = world.z; const gap = r * 1.35 * b.root.scale.x;
      for (let i = 0; i < n; i++) {
        const c = at[i], dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz) || 1e-3;
        if (d > gap) { c.x = px + dx / d * gap; c.z = pz + dz / d * gap; }
        const s = Math.sin(t * 3 - i * .7) * r * .7, m = b.coils[i], k = b.root.scale.x;
        m.position.set(c.x - dz / d * s, ground(c.x, c.z) - low + m.userData.size * k * .8 + (neck ? lift * k * Math.max(0, 1 - (i + .4) / 5.5) ** 1.4 : i === 0 ? lift * .5 : 0), c.z + dx / d * s); m.scale.setScalar(m.userData.size * k); m.lookAt(px, m.position.y, pz);
        px = c.x; pz = c.z;
      }
    };
    b.jump = () => { at.length = 0; };
    b.path = at;
    return b;
  }

  function bats(o) {
    const b = {root: new T.Group(), skin: skinOf(), radius: .6}, all = [];
    for (let i = 0; i < 9; i++) {
      const g = new T.Group();
      const m = limb({root: g, skin: b.skin}, [piece(ball(.1), '#3a2440', [0, 0, 0], [0, 0, 0], [1, .9, 1.4]), piece(cone(.03, .09, 4), '#3a2440', [-.05, .11, -.06]), piece(cone(.03, .09, 4), '#3a2440', [.05, .11, -.06]), ...eyes('#ff3b3b', .03, -.13, .04, .018)]);
      const wing = s => { const w = limb({root: g, skin: b.skin}, [piece(cone(.17, .42, 3), '#5d2a52', [s * .24, 0, .02], [0, 0, -s * PI / 2], [1, 1, .15])]); return w; };
      all.push({g, m, w1: wing(-1), w2: wing(1), a: i * .7, r: .3 + (i % 3) * .22, y: 1 + (i % 4) * .28}); b.root.add(g);
    }
    b.update = (dt, t, speed, wind) => { for (const x of all) { const a = t * 2.2 + x.a * 2; x.g.position.set(Math.cos(a) * x.r * (1 - .6 * wind), x.y + Math.sin(t * 3 + x.a) * .2, Math.sin(a) * x.r * (1 - .6 * wind)); x.g.rotation.y = -a; x.w1.rotation.z = Math.sin(t * 22 + x.a) * .8; x.w2.rotation.z = -x.w1.rotation.z; } };
    return b;
  }

  /** Mãe-do-ouro: a woman of golden fire. */
  function flame(o) {
    const b = {root: new T.Group(), skin: skinOf(), radius: .5}, tongues = [];
    const core = limb(b, [piece(ball(.2), '#fff3c4', [0, 1.75, 0], [0, 0, 0], [1, 1, 1], true), piece(cone(.42, 1.35, 9), '#ffc53d', [0, .95, 0], [0, 0, 0], [1, 1, 1], true), piece(rod(.2, .12, .4), '#ffe083', [0, 1.4, 0], [0, 0, 0], [1, 1, 1], true),
      piece(box(.04, .05, .02), '#8a3a00', [-.07, 1.77, -.19], [0, 0, 0], [1, 1, 1], true), piece(box(.04, .05, .02), '#8a3a00', [.07, 1.77, -.19], [0, 0, 0], [1, 1, 1], true)]);
    for (let i = 0; i < 7; i++) { const g = limb(b, [piece(cone(.15, .8, 5), i % 2 ? '#ff7a1f' : '#ffb52e', [0, .3, 0], [0, 0, 0], [1, 1, 1], true)], Math.cos(i * .9) * .3, i < 4 ? .4 : 1.75, Math.sin(i * .9) * .3 + (i < 4 ? 0 : .12)); tongues.push(g); }
    b.update = (dt, t, speed, wind) => { core.position.y = .25 + Math.sin(t * 2.4) * .12; tongues.forEach((g, i) => { g.scale.y = 1 + .45 * Math.sin(t * 9 + i * 2) + wind; g.rotation.x = .25 * Math.sin(t * 5 + i); }); };
    return b;
  }

  const MODELS = {
    saci: () => biped({skin: '#3b2219', cloth: '#d92b22', pants: '#d92b22', shirt: '#3b2219', oneLeg: true, boots: '#3b2219', eyes: '#fff', big: 1.05,
      onHead: [piece(cone(.23, .36, 8), '#e5301f', [0, .4, .02], [.25, 0, 0]), piece(ball(.08), '#e5301f', [0, .54, .17]), piece(rod(.012, .012, .2, 5), '#7a4a22', [.07, .07, -.26], [PI / 2 - .3, 0, 0]), piece(ball(.035), '#c98a48', [.07, .07, -.36])],
      also: (b, t) => { if (!b.dust) { b.dust = new T.Group(); for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.TorusGeometry(.32 + i * .13, .035, 4, 16), new T.MeshBasicMaterial({color: '#c9f0d8', transparent: true, opacity: .35, depthWrite: false})); m.rotation.x = PI / 2; m.position.y = .1 + i * .2; b.dust.add(m); } b.root.add(b.dust); } b.dust.children.forEach((m, i) => { m.position.x = Math.sin(t * 9 + i * 2) * .06; m.position.z = Math.cos(t * 9 + i * 2) * .06; }); }}),
    caipora: () => beast({fur: '#4a3a34', belly: '#6d574b', long: 1.05, high: .62, wide: .27, snout: .28, snoutColor: '#8d6d60', eyes: '#ffe28a', onHead: [piece(cone(.03, .14, 4), '#fff1d0', [-.09, .16, -.62], [-.4, 0, 0]), piece(cone(.03, .14, 4), '#fff1d0', [.09, .16, -.62], [-.4, 0, 0])],
      onBody: [piece(rod(.15, .19, .5), '#b5542d', [0, 1.14, 0]), piece(ball(.17), '#b5542d', [0, 1.55, 0]), piece(cone(.3, .62, 7), '#ff4a1c', [0, 1.78, .1], [.35, 0, 0]), ...eyes('#d7ff5a', 1.57, -.15, .06, .03), piece(rod(.02, .02, 1.3, 5), '#caa36a', [.32, 1.2, -.2], [1.2, 0, 0]), piece(cone(.05, .2, 4), '#dfe9ee', [.32, 1.45, -.84], [-1.94, 0, 0]), piece(rod(.05, .05, .4), '#b5542d', [.22, 1.2, -.12], [.7, 0, .5]), piece(rod(.05, .05, .4), '#b5542d', [-.22, 1.2, -.08], [.7, 0, -.5])]}),
    corpo_seco: () => biped({skin: '#a48e6b', cloth: '#5f4e3a', pants: '#6a5740', thin: true, reach: 1.15, claws: '#4a3a28', eyes: '#c8ff7a', hunch: .22, both: true, onHead: [piece(cone(.03, .2, 4), '#cbbd98', [-.12, .32, .05], [0, 0, .5]), piece(cone(.03, .24, 4), '#cbbd98', [.05, .37, .05], [0, 0, -.2]), piece(box(.12, .03, .03), '#2b1e12', [0, .06, -.17])], onBody: [0, 1, 2].map(i => piece(box(.26, .025, .2), '#d6c7a2', [0, 1.05 + i * .1, -.05]))}),
    bruxa: () => biped({skin: '#7fa35d', cloth: '#3b2a5c', shirt: '#3b2a5c', sleeve: '#4b3672', robe: true, eyes: '#ff5b3b', claws: '#2a1a10', onHead: [piece(rod(.42, .42, .03, 10), '#241742', [0, .3, 0]), piece(cone(.2, .55, 7), '#241742', [0, .58, .03], [.15, 0, 0]), piece(cone(.045, .26, 5), '#7fa35d', [0, .13, -.27], [-1.9, 0, 0]), piece(box(.36, .34, .1), '#c9c3b2', [0, .08, .14])], inHand: [piece(rod(.02, .03, 1.5, 5), '#6b4423', [0, -.62, -.1]), piece(ball(.11), '#ff5bd2', [0, .18, -.1], [0, 0, 0], [1, 1, 1], true)]}),
    pisadeira: () => biped({skin: '#c9a58a', cloth: '#8e2f4d', shirt: '#8e2f4d', sleeve: '#c9a58a', robe: true, thin: true, reach: 1.35, claws: '#3a1c1c', eyes: '#fff', hunch: .3, both: true, onHead: [piece(cone(.05, .34, 5), '#c9a58a', [0, .12, -.3], [-1.8, 0, 0]), piece(ball(.23), '#e9e3d4', [0, .24, .09], [0, 0, 0], [1.15, 1, .9]), piece(cone(.12, .6, 5), '#e9e3d4', [.16, .02, .2], [PI, 0, .2]), piece(cone(.12, .6, 5), '#e9e3d4', [-.16, .02, .2], [PI, 0, -.2])]}),
    lobisomem: () => beast({fur: '#4d4a5c', belly: '#77728a', long: 1.35, high: .95, wide: .34, snout: .34, eyes: '#ffce2e', ears: '#322f40', onBody: [piece(cone(.24, .5, 5), '#322f40', [0, 1.32, -.42], [.9, 0, 0]), piece(cone(.2, .45, 5), '#322f40', [0, 1.28, -.08], [.9, 0, 0])], onHead: [piece(cone(.03, .12, 4), '#fff', [-.07, .12, -.72], [PI, 0, 0]), piece(cone(.03, .12, 4), '#fff', [.07, .12, -.72], [PI, 0, 0])], tail: [piece(cone(.15, .8, 6), '#322f40', [0, -.05, .32], [PI / 2 + .4, 0, 0])]}),
    boto: () => biped({skin: '#e79aa8', cloth: '#f5f5f0', pants: '#f5f5f0', sleeve: '#f5f5f0', boots: '#3a2a20', eyes: '#3df0ff', onHead: [piece(rod(.36, .36, .03, 12), '#f3e7c2', [0, .28, 0]), piece(rod(.17, .2, .16, 10), '#f3e7c2', [0, .37, 0]), piece(rod(.2, .205, .05, 10), '#1d2b52', [0, .31, 0]), piece(cone(.07, .3, 6), '#e79aa8', [0, .1, -.27], [-PI / 2 - .1, 0, 0])], onBody: [piece(box(.1, .3, .02), '#e8412e', [0, 1.18, -.26])]}),
    mula_sem_cabeca: () => beast({fur: '#3c2620', belly: '#573528', long: 1.5, high: 1.15, wide: .33, hoof: '#c9d2dc', head: [piece(rod(.17, .27, .6), '#3c2620', [0, .12, -.1], [-.6, 0, 0]), piece(cone(.26, .7, 7), '#ff7a1f', [0, .62, -.34], [-.2, 0, 0], [1, 1, 1], true), piece(cone(.17, .95, 6), '#ffc53d', [.05, .72, -.3], [.1, 0, -.1], [1, 1, 1], true), piece(cone(.1, .6, 5), '#fff3c4', [-.05, .6, -.4], [-.3, 0, .1], [1, 1, 1], true)], tail: [piece(cone(.12, .9, 5), '#ff7a1f', [0, 0, .35], [PI / 2 + .3, 0, 0], [1, 1, 1], true)]}),
    capelobo: () => beast({fur: '#6b5238', belly: '#97764d', long: 1.3, high: .9, wide: .36, snout: .8, droop: .35, eyes: '#ff7a4a', ears: '#4a3725', onBody: [piece(box(.1, .3, 1.5), '#2d2118', [0, 1.28, .05])], tail: [piece(cone(.24, 1, 6), '#4a3725', [0, -.1, .4], [PI / 2 + .5, 0, 0])]}),
    boitata: () => serpent({scale: '#ff7a1f', stripe: '#e0441a', belly: '#ffd25e', eyes: '#ffffff', flame: true, count: 14, thick: .29}),
    mapinguari: () => biped({skin: '#7a4a2a', cloth: '#7a4a2a', pants: '#6a3f22', fat: 1.75, reach: 1.25, claws: '#efe3c4', both: true, hunch: .15, head: [piece(ball(.27), '#7a4a2a', [0, .1, 0]), piece(ball(.12), '#ffffff', [0, .16, -.2], [0, 0, 0], [1, 1, 1], true), piece(ball(.055), '#c21818', [0, .16, -.31], [0, 0, 0], [1, 1, 1], true)], onBody: [piece(ball(.27), '#5a1015', [0, .98, -.3], [0, 0, 0], [1.1, .65, .4]), ...[-.18, -.06, .06, .18].map(x => piece(cone(.035, .13, 4), '#fff6dc', [x, 1.08, -.4], [PI, 0, 0])), ...[-.12, 0, .12].map(x => piece(cone(.035, .12, 4), '#fff6dc', [x, .88, -.4]))]}),
    demonio: () => biped({skin: '#b3261e', cloth: '#3a0f16', pants: '#3a0f16', fat: 1.15, claws: '#1a0a0a', eyes: '#ffe34a', onHead: [-1, 1].map(s => piece(cone(.06, .42, 5), '#f0dfb8', [s * .15, .4, 0], [.2, 0, -s * .5])), inHand: [piece(ball(.13), '#ff7a1f', [0, -.8, 0], [0, 0, 0], [1, 1, 1], true)], onBody: [-1, 1].map(s => piece(cone(.35, .9, 3), '#5e141b', [s * .5, 1.35, .25], [0, 0, -s * 1.1], [1, 1, .12]))}),
    cuca: () => biped({skin: '#5f9a3f', cloth: '#c0392b', shirt: '#c0392b', sleeve: '#5f9a3f', robe: true, fat: 1.25, claws: '#f4ecd0', eyes: '#ffef5a', head: [piece(ball(.22), '#5f9a3f', [0, .14, 0]), piece(box(.24, .1, .55), '#5f9a3f', [0, .13, -.36]), piece(box(.2, .06, .5), '#cfe08f', [0, .05, -.34], [.12, 0, 0]), ...[-.08, .08].flatMap(x => [-.2, -.35, -.5].map(z => piece(cone(.02, .07, 4), '#fff', [x, .06, z], [PI, 0, 0]))), ...[-1, 1].map(s => piece(ball(.08), '#79b552', [s * .11, .33, -.1])), ...eyes('#fff36a', .35, -.17, .11, .035), piece(ball(.27), '#f6d24a', [0, .26, .13], [0, 0, 0], [1.2, 1, .8]), piece(cone(.16, .75, 6), '#f6d24a', [.2, -.12, .16], [PI, 0, .15]), piece(cone(.16, .75, 6), '#f6d24a', [-.2, -.12, .16], [PI, 0, -.15])], onBody: [piece(cone(.2, 1.1, 6), '#5f9a3f', [0, .3, .7], [1.9, 0, 0])]}),
    boiuna: () => serpent({scale: '#1d1a33', stripe: '#2c2850', belly: '#6d64a8', eyes: '#e9f3ff', count: 18, thick: .44}),
    titanboa: () => serpent({scale: '#4a6b30', stripe: '#22331c', belly: '#d0b96c', eyes: '#ffb51f', count: 30, thick: .78, neck: 2.3, onHead: [...[-1, 1].flatMap(s => [piece(cone(.12, .55, 5), '#fff6dc', [s * .4, .72, -1.55], [PI, 0, 0]), piece(ball(.3, 0), '#22331c', [s * .5, 1.95, -.55], [0, 0, 0], [.8, .5, 1.5]), piece(ball(.07, 0), '#120f0a', [s * .2, 1.5, -1.72])]), piece(ball(.5), '#22331c', [0, 2, .1], [0, 0, 0], [1.1, .3, 1.5]), piece(box(.07, .03, 1.1), '#c0303a', [0, .95, -2.05], [.15, 0, 0]), ...[-1, 1].map(s => piece(box(.05, .03, .45), '#c0303a', [s * .1, .87, -2.7], [.15, -s * .5, 0]))]}),
    sucuri: () => serpent({scale: '#5a7a2c', stripe: '#2f4a1c', belly: '#d8c878', eyes: '#ffd84a', count: 15, thick: .33}),
    anhanga: () => beast({fur: '#eef0f6', belly: '#ffffff', long: 1.3, high: 1.2, wide: .27, snout: .26, eyes: '#ff2a2a', ears: '#cfd4e4', hoof: '#6a6f88', onHead: [-1, 1].flatMap(s => [piece(rod(.02, .035, .75, 5), '#cbb48c', [s * .24, .85, -.2], [.2, 0, -s * .55]), piece(rod(.015, .025, .4, 5), '#cbb48c', [s * .42, 1.02, -.32], [-.7, 0, -s * .2]), piece(rod(.015, .025, .35, 5), '#cbb48c', [s * .32, .98, -.08], [.8, 0, -s * .1])])}),
    iara: () => biped({skin: '#7d5a3c', cloth: '#1fa39a', shirt: '#1fa39a', sleeve: '#7d5a3c', robe: true, eyes: '#7dfff0', both: true, onHead: [piece(ball(.2), '#10202a', [0, .22, .06], [0, 0, 0], [1.05, .9, 1]), piece(cone(.22, 1.1, 6), '#10202a', [0, -.25, .17], [PI, 0, 0], [1, 1, .5]), ...[-.13, 0, .13].map((x, i) => piece(ball(.06, 0), ['#ff5f8a', '#ffd24a', '#ff5f8a'][i], [x, .36, -.08]))], onBody: [piece(cone(.42, .7, 4), '#38d6c4', [0, .18, .5], [1.35, 0, 0], [1, 1, .25]), ...[0, 1, 2].map(i => piece(rod(.3 + i * .05, .32 + i * .05, .04, 8), '#6df0d8', [0, .85 - i * .25, 0]))]}),
    mae_do_ouro: () => flame({}),
    vampire_swarm: () => bats({}),
    vampire_knight: () => biped({skin: '#d5d0df', cloth: '#5b6a80', pants: '#39465a', shirt: '#6d7e96', sleeve: '#5b6a80', boots: '#1a1f2b', fat: 1.2, eyes: '#ff2f2f', onHead: [piece(ball(.215), '#74859c', [0, .22, .04], [0, 0, 0], [1.02, .9, 1.02]), piece(box(.05, .3, .4), '#a3202f', [0, .45, .03]), ...[-1, 1].map(s => piece(cone(.05, .3, 4), '#a9b8ca', [s * .24, .36, .02], [0, 0, -s * .7])), piece(cone(.018, .07, 4), '#fff', [-.05, .04, -.185], [PI, 0, 0]), piece(cone(.018, .07, 4), '#fff', [.05, .04, -.185], [PI, 0, 0])],
      onBody: [piece(box(.78, 1.25, .05), '#7c1626', [0, .82, .3], [.14, 0, 0]), piece(box(.2, .2, .04), '#c9a24a', [0, 1.2, -.31], [0, 0, PI / 4]), piece(box(.1, .1, .06), '#a3202f', [0, 1.2, -.32], [0, 0, PI / 4]), ...[-1, 1].map(s => piece(ball(.17), '#8495ab', [s * .38, 1.38, 0], [0, 0, 0], [1.2, .8, 1.1]))], inHand: [piece(box(.05, .06, 1.35), '#dcefff', [0, -.68, -.85]), piece(box(.34, .07, .07), '#c9a24a', [0, -.68, -.16]), piece(box(.02, .02, 1.3), '#8fd8ff', [0, -.63, -.85], [0, 0, 0], [1, 1, 1], true)]}),
    vampire_sorceress: () => biped({skin: '#dccfe0', cloth: '#5a1340', shirt: '#7a1a50', sleeve: '#3d0f38', robe: true, eyes: '#8fa6ff', claws: '#e8e2ea', both: true, onHead: [piece(ball(.2), '#efeaf5', [0, .23, .05], [0, 0, 0], [1.05, .88, 1]), piece(cone(.2, 1.15, 7), '#efeaf5', [0, -.24, .17], [PI, 0, 0], [1.1, 1, .5]), ...[-1, 0, 1].map(s => piece(cone(.035, s ? .2 : .3, 4), '#c9a24a', [s * .1, .42, -.06])), piece(cone(.015, .06, 4), '#fff', [-.04, .05, -.18], [PI, 0, 0]), piece(cone(.015, .06, 4), '#fff', [.04, .05, -.18], [PI, 0, 0])],
      onBody: [...[-1, 1].map(s => piece(cone(.24, .6, 3), '#a3202f', [s * .2, 1.52, .12], [.2, 0, -s * .5], [1, 1, .2])), piece(rod(.47, .5, .06, 9), '#c9a24a', [0, .1, 0]), piece(ball(.05, 0), '#8fa6ff', [0, 1.3, -.24], [0, 0, 0], [1, 1, 1], true)], inHand: [piece(ball(.13, 0), '#6f8cff', [0, -.92, -.1], [0, 0, 0], [1, 1, 1], true), piece(ball(.07, 0), '#ffffff', [0, -.92, -.1], [0, 0, 0], [1, 1, 1], true)],}),
    gargoyle: () => { const o = '#8a94a3', d = '#67717f', b = biped({skin: o, cloth: o, pants: d, fat: 1.45, hunch: .3, both: true, reach: 1.2, claws: '#3b434f', eyes: '#ffb52e', head: [piece(ball(.25), o, [0, .12, 0], [0, 0, 0], [1, .9, 1.05]), piece(box(.24, .16, .3), d, [0, .04, -.26]), ...eyes('#ffb52e', .2, -.2, .1, .035), ...[-1, 1].flatMap(s => [piece(cone(.07, .42, 5), d, [s * .17, .4, .02], [.3, 0, -s * .55]), piece(cone(.05, .24, 4), o, [s * .27, .16, .02], [0, 0, -s * 1.3]), piece(cone(.022, .1, 4), '#e8edf2', [s * .07, .1, -.41])])], onBody: [0, 1, 2].map(i => piece(cone(.08, .24, 4), d, [0, 1.35 - i * .24, .3], [1.4, 0, 0]))});
      // a membrane between stone fingers, seen from both sides
      const skin = [[0, 0], [.55, .75], [1.75, 1.05], [1.45, .2], [1.1, .42], [.95, -.25], [.6, .1], [.35, -.5]], sheet = s => { const g = new T.BufferGeometry(), v = []; for (let i = 1; i < 7; i++) { const t = [skin[i === 1 ? 0 : 1], skin[i === 1 ? 7 : i], skin[i === 1 ? 1 : i + 1]].map(([x, y]) => [s * x, y, 0]); v.push(...t, t[0], t[2], t[1]); } g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); return g; };
      const bone = (s, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1]; return piece(rod(.03, .05, Math.hypot(dx, dy), 5), d, [s * (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], [0, 0, -s * Math.atan2(dx, dy)]); };
      const wing = s => limb(b, [piece(sheet(s), '#7d8796'), bone(s, skin[0], skin[1]), ...[2, 3, 5, 7].map(i => bone(s, skin[1], skin[i]))], s * .2, 1.3, .3), L = wing(-1), W = wing(1), u = b.update;
      b.update = (dt, t, speed, wind, ...more) => { u(dt, t, speed, wind, ...more); const f = Math.sin(t * (speed > 1 ? 9 : 2.2)) * (speed > 1 ? .5 : .12) + wind * .7; L.rotation.set(0, .3, -f); W.rotation.set(0, -.3, f); }; return b; },
    vampire_thrall: () => biped({skin: '#c8c4d6', cloth: '#2b2a3a', pants: '#1f1e2b', sleeve: '#d9d5c5', boots: '#120f18', eyes: '#ff2f2f', claws: '#e8e2ea', hunch: .12, both: true, onHead: [piece(ball(.195), '#1a1622', [0, .25, .05], [0, 0, 0], [1.02, .8, 1]), piece(cone(.015, .06, 4), '#fff', [-.04, .05, -.18], [PI, 0, 0]), piece(cone(.015, .06, 4), '#fff', [.04, .05, -.18], [PI, 0, 0])], onBody: [piece(box(.6, 1, .04), '#6b1626', [0, .95, .24], [.12, 0, 0])]}),
  };
  function creature(def) {
    const c = ELEMENT[def.element];
    const make = MODELS[def.id] || {biped: () => biped({skin: c, cloth: '#3a3040'}), beast: () => beast({fur: c}), serpent: () => serpent({scale: c, belly: '#ddd'}), flyer: () => bats({}), machine: () => biped({skin: '#8a8f98', cloth: '#5a6068', fat: 1.5})}[def.form];
    const b = make(), size = .9 + .05 * def.tier;
    b.root.scale.setScalar(size); b.radius *= size;
    b.root.add(shadow(b.radius * 1.5 / size));
    return b;
  }

  /** Night, over a place that was built by day: everything that shines by itself goes dark blue, and the lamps come out. */
  function nightfall(l, on) {
    if (!l.byDay) {
      l.byDay = []; l.fogByDay = [l.fog.color.clone(), l.fog.near, l.fog.far]; const seen = new Set();
      l.group.traverse(m => { if (m.isLight) l.byDay.push([m, m.color.clone(), m.intensity]); const k = m.material; if (k && !seen.has(k) && k.blending !== T.AdditiveBlending && (k.isMeshBasicMaterial || k.isSpriteMaterial)) { seen.add(k); l.byDay.push([k, k.color.clone()]); } });
      const r = random(9), p = []; for (let i = 0; i < 420; i++) { const a = r(0, 2 * PI), h = r(.06, 1.35), d = 212; p.push(Math.cos(a) * Math.cos(h) * d, Math.sin(h) * d, Math.sin(a) * Math.cos(h) * d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); l.heaven = new T.Group(); l.sky.add(l.heaven); const stars = new T.Points(g, new T.PointsMaterial({map: dotTex, color: '#dcecff', size: 2.6, fog: false, transparent: true, opacity: .85, depthWrite: false})), moon = new T.Sprite(new T.SpriteMaterial({map: dotTex, color: '#dff0ff', fog: false, depthWrite: false, transparent: true})), halo = new T.Sprite(new T.SpriteMaterial({map: dotTex, color: '#6f9fd0', fog: false, depthWrite: false, transparent: true, opacity: .6, blending: T.AdditiveBlending}));
      moon.position.set(-150, 118, 60); moon.scale.setScalar(26); halo.position.copy(moon.position); halo.scale.setScalar(130); l.heaven.add(stars, halo, moon);
    }
    for (const [m, c, power] of l.byDay) { m.color.copy(c); if (power) m.intensity = power; if (on) { if (m.isHemisphereLight) { m.color.set('#7d9fe0'); m.intensity = power * .62; } else if (m.isLight) { m.color.set('#b4cdff'); m.intensity = power * .5; } else m.color.multiply(new T.Color('#2c3f78')); } }
    l.fog.color.copy(l.fogByDay[0]); l.fog.near = l.fogByDay[1]; l.fog.far = l.fogByDay[2]; if (on) { l.fog.color.set('#16264a'); l.fog.far *= .8; } l.heaven.visible = on; l.nights?.(on);
  }

  /** A painted board with a name on it. */
  function signOf(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 88; const g = c.getContext('2d'); g.fillStyle = '#5a3420'; g.fillRect(0, 0, 512, 88); g.fillStyle = '#f9e7bd'; g.font = '46px "IM Fell Double Pica", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 47, 480);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  // ---------------------------------------------------------------- plants
  const flora = (() => {
    const bark = '#5b3a35', green = ['#1f6b4c', '#2b7f55', '#175443', '#3b8f58'];
    const canopy = (x, y, z, s, i) => piece(ball(1, 1), green[i % 4], [x, y, z], [i, i * 2, 0], [s, s * .55, s]);
    const jatoba = k => join([piece(rod(.2, .42, 7, 7), bark, [0, 3.4, 0]), ...[0, 1, 2, 3].map(i => piece(cone(.22, 1.5, 4), bark, [Math.cos(i * 1.57 + k) * .42, .55, Math.sin(i * 1.57 + k) * .42], [Math.sin(i * 1.57 + k) * .35, 0, -Math.cos(i * 1.57 + k) * .35 * -1])),
      piece(rod(.07, .14, 2.4, 5), bark, [.8, 6, .2], [0, 0, -.9]), piece(rod(.07, .14, 2.4, 5), bark, [-.7, 6.2, -.4], [.4, 0, .8]),
      canopy(0, 7.8, 0, 2.7, k), canopy(1.9, 7, .5, 1.9, k + 1), canopy(-1.7, 7.3, -.8, 2, k + 2), canopy(.2, 6.9, -1.9, 1.6, k + 3), ...[0, 1, 2].map(i => piece(rod(.025, .025, 3 + i * .7, 4), '#2f6b46', [Math.cos(i * 2.2) * 1.7, 5.4 - i * .3, Math.sin(i * 2.2) * 1.6]))]);
    const palm = join([...[0, 1, 2, 3, 4].map(i => piece(rod(.12 - i * .012, .15 - i * .012, 1.35, 6), i % 2 ? '#8a6a55' : '#7a5b49', [Math.sin(i * .35) * .35, .65 + i * 1.28, 0], [0, 0, -.13 * i * .6])),
      ...Array.from({length: 9}, (_, i) => { const a = i * .698, d = 1.05; return [piece(box(1.5, .035, .34), green[i % 4], [.5 + Math.cos(a) * d * .7, 6.75, Math.sin(a) * d * .7], [0, -a, .18]), piece(box(1.3, .03, .24), green[(i + 1) % 4], [.5 + Math.cos(a) * d * 1.85, 6.5, Math.sin(a) * d * 1.85], [0, -a, -.55])]; }).flat(), piece(ball(.13), '#d9792f', [.35, 6.35, .2]), piece(ball(.13), '#d9792f', [.62, 6.3, -.1])]);
    const fern = join(Array.from({length: 8}, (_, i) => piece(box(.95, .02, .2), green[i % 4], [Math.cos(i * .785) * .42, .3, Math.sin(i * .785) * .42], [0, -i * .785, .55 - (i % 2) * .25])));
    const heliconia = join([piece(rod(.02, .03, 1.1, 4), '#3b8f58', [0, .5, 0]), ...[0, 1, 2, 3].map(i => piece(cone(.09, .34, 4), i % 2 ? '#ff8a3d' : '#ff3f3a', [(i % 2 ? 1 : -1) * .12, .75 + i * .13, 0], [0, 0, (i % 2 ? -1 : 1) * 1.1])), ...[0, 1, 2].map(i => piece(box(.24, .02, .9), green[i], [Math.cos(i * 2.1) * .3, .45, Math.sin(i * 2.1) * .3], [.6, i * 2.1, 0]))]);
    const banana = join(Array.from({length: 7}, (_, i) => piece(box(.55, .03, 1.9), i % 2 ? '#4aa35f' : '#2f8a55', [Math.sin(i * .9) * .65, 1.35, Math.cos(i * .9) * .65], [-.75, i * .9, 0])).concat(piece(rod(.1, .15, 1.2, 6), '#6a8a4a', [0, .5, 0])));
    return {jatoba, palm, fern, heliconia, banana, green};
  })();

  // ---------------------------------------------------------------- the jungle
  const LENGTH = 62, WIDTH = 17;
  const pathZ = x => 4.2 * Math.sin(x * .062) + 2.1 * Math.sin(x * .137 + 1);
  /** The carts' road leaves the trail here, to the north. */
  const ROAD = {x: 14, end: pathZ(14) - 15.5}, onRoad = (x, z) => z < pathZ(x) && z > ROAD.end - 9 ? Math.abs(x - ROAD.x - 1.2 * Math.sin(z * .25)) : 99;
  /** And here, to the south, not far from the school, is the hole in the rock that talks. */
  const HOLE = {x: 36, z: pathZ(36) + 14.4}, onTrack = (x, z) => z > pathZ(x) && z < HOLE.z + 5 ? Math.abs(x - HOLE.x - .9 * Math.sin((HOLE.z - z) * .4)) : 99;
  /** Half way, also to the south: the path to a village, and the smoke over it. */
  const SMOKE = {x: 2, z: pathZ(2) + 14.4}, onPath = (x, z) => z > pathZ(x) && z < SMOKE.z + 27 ? Math.abs(x - SMOKE.x - .8 * Math.sin((SMOKE.z - z) * .35)) : 99;
  const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const ground = (x, z) => { const d = Math.abs(z - pathZ(x)); return smooth(3.5, 20, d) * (1.4 + Math.sin(x * .21 + z * .13) * .8 + Math.sin(z * .31 - x * .09) * .6) + smooth(24, 60, d) * 7; };

  function jungle() {
    const r = random(1822), solids = [], scene = new T.Group(), {jatoba, palm, fern, heliconia, banana} = flora;
    // sky: dusk over Guanabara, with the Sugarloaf and the Corcovado in front of it
    const sc = document.createElement('canvas'); sc.width = 16; sc.height = 256;
    const sx = sc.getContext('2d'), sg = sx.createLinearGradient(0, 0, 0, 256);
    [[0, '#241d4d'], [.28, '#4a2c69'], [.42, '#9a4577'], [.49, '#f0786c'], [.515, '#ffb27a'], [.53, '#6d4468'], [1, '#33244a']].forEach(([a, c]) => sg.addColorStop(a, c));
    sx.fillStyle = sg; sx.fillRect(0, 0, 16, 256);
    const skyTex = new T.CanvasTexture(sc); skyTex.colorSpace = T.SRGBColorSpace;
    const sky = new T.Mesh(new T.SphereGeometry(230, 24, 24), new T.MeshBasicMaterial({map: skyTex, side: T.BackSide, fog: false, depthWrite: false}));
    sky.renderOrder = -3; scene.add(sky);
    const far = new T.Group(); scene.add(far);
    const hill = (x, z, w, h, c, lean = 0) => { const m = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({color: c, fog: false})); m.scale.set(w, h, w * .7); m.position.set(x, -4, z); m.rotation.z = lean; far.add(m); };
    hill(205, -40, 26, 62, '#5d3a68', .08); hill(190, 5, 34, 26, '#573563'); hill(180, 60, 44, 34, '#643d6c'); hill(196, 95, 20, 60, '#6d4371', -.1); hill(-190, -70, 60, 44, '#593665'); hill(-200, 40, 46, 58, '#613a69'); hill(0, -205, 90, 38, '#553362'); hill(90, 200, 80, 42, '#553362');
    const sun = new T.Sprite(new T.SpriteMaterial({map: dotTex, color: '#ffd9a0', fog: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending})); sun.position.set(196, 22, -12); sun.scale.setScalar(70); scene.add(sun);
    const stars = new T.BufferGeometry(), sp = []; for (let i = 0; i < 260; i++) { const a = r(0, PI * 2), h = r(.35, 1); sp.push(Math.cos(a) * 215 * (1 - h * .6), 60 + h * 150, Math.sin(a) * 215 * (1 - h * .6)); }
    stars.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); scene.add(new T.Points(stars, new T.PointsMaterial({map: dotTex, color: '#ffe9f2', size: 2.6, fog: false, transparent: true, opacity: .75, depthWrite: false})));

    scene.add(new T.HemisphereLight('#ffb3bd', '#17504a', 1.9));
    const low = new T.DirectionalLight('#ffb070', 2.6); low.position.set(60, 26, -14); scene.add(low);
    const cool = new T.DirectionalLight('#7f8cff', .8); cool.position.set(-40, 30, 30); scene.add(cool);

    // ground
    const g = new T.PlaneGeometry(200, 130, 150, 98); g.rotateX(-PI / 2);
    const p = g.attributes.position, col = [], c = new T.Color(), moss = new T.Color('#1d5a45'), leaf = new T.Color('#2b7350'), dirt = new T.Color('#b8794a'), wet = new T.Color('#7d4d3a');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.abs(z - pathZ(x)) + r(-.5, .5);
      p.setY(i, ground(x, z));
      c.copy(moss).lerp(leaf, r()); c.lerp(d < 1.3 ? dirt : wet, 1 - smooth(1.3, 3.1, Math.min(d, onRoad(x, z) + .6, onTrack(x, z) + 1, onPath(x, z) + .7))); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const soil = new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true})); scene.add(soil);

    const leafy = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
    const many = (geo, spots) => {
      const m = new T.InstancedMesh(geo, leafy, spots.length), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
      spots.forEach((s, i) => { M.compose(new T.Vector3(s.x, s.y ?? ground(s.x, s.z) - .05, s.z), q.setFromEuler(e.set(s.tilt || 0, s.turn, 0)), new T.Vector3(s.size, s.size * (s.tall || 1), s.size)); m.setMatrixAt(i, M); m.setColorAt(i, c.setHSL(.42 + r(-.05, .05), .1, r(.72, 1))); });
      m.frustumCulled = false; scene.add(m); return m;
    };
    const free = (near, wide, ends = 6) => { for (;;) { const x = r(-LENGTH - 22, LENGTH + 22), side = r() < .5 ? -1 : 1, z = pathZ(x) + side * (near + Math.pow(r(), 1.5) * wide); if (Math.abs(x - LENGTH + 2) > ends || Math.abs(z - pathZ(x)) > 9) if (Math.abs(x + LENGTH - 2) > ends + 2 || Math.abs(z - pathZ(x)) > 9) return {x, z, turn: r(0, 6.3)}; } };
    const plant = (geo, n, near, wide, a, b, trunk) => many(geo, Array.from({length: n}, () => { const s = free(near, wide); s.size = r(a, b); s.tall = r(.85, 1.25); if (onRoad(s.x, s.z) < 2.6 + (trunk || 0) * 3) s.x += s.x < ROAD.x ? -6 : 6; if (onTrack(s.x, s.z) < 2.4 + (trunk || 0) * 5) s.x += s.x < HOLE.x ? -6 : 6; if (onPath(s.x, s.z) < 2.6 + (trunk || 0) * 6) s.x += s.x < SMOKE.x ? -8 : 8; if (trunk && Math.abs(s.z - pathZ(s.x)) < WIDTH + 3) solids.push({x: s.x, z: s.z, r: trunk * s.size}); return s; }));

    plant(jatoba(0), 150, 5.5, 34, .8, 1.5, .5); plant(jatoba(1), 120, 5.5, 34, .7, 1.7, .5);
    plant(palm, 95, 4.4, 26, .7, 1.25, .28);
    const small = [plant(fern, 620, 2.7, 22, .6, 1.5)];
    small.push(plant(heliconia, 110, 2.8, 12, .7, 1.25));
    plant(banana, 70, 4, 16, .8, 1.5, .2);
    plant(join([piece(ball(.6, 0), '#6a5b74', [0, .2, 0], [.3, .2, 0], [1.2, .8, 1]), piece(ball(.35, 0), '#2b7f55', [.1, .52, 0], [0, 0, 0], [1.3, .4, 1.1])]), 46, 3.2, 14, .5, 1.6, .65);

    // the inn at one end, the school gate at the other
    const lamps = [], lamp = (x, y, z, s = 1.6) => { const m = new T.Sprite(new T.SpriteMaterial({map: dotTex, color: '#ffb84d', transparent: true, depthWrite: false, blending: T.AdditiveBlending})); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); lamps.push(m); };
    const place = (pieces, x, z, turn) => { const m = new T.Mesh(join(pieces), new T.MeshLambertMaterial({vertexColors: true})); m.position.set(x, ground(x, z), z); m.rotation.y = turn; scene.add(m); return m; };
    const wall = '#fdf3e3', blue = '#2247b8', roof = '#c9583a';
    const ix = -LENGTH - 1, iz = pathZ(ix), lime = '#fbf4e4', ochre = '#d9952b';
    place([...[-1, 1].flatMap(s => [piece(box(1.2, 4.6, 1.2), lime, [0, 2.3, s * 3.2]), piece(box(1.3, .8, 1.3), ochre, [0, .4, s * 3.2]), piece(box(1.6, .28, 1.6), ochre, [0, 4.7, s * 3.2]), piece(cone(.75, .9, 4), roof, [0, 5.25, s * 3.2], [0, PI / 4, 0]), piece(box(.5, 2.6, 6), lime, [0, 1.3, s * 6.8]), piece(box(.8, .2, 6), roof, [0, 2.7, s * 6.8]),
      // the first houses of the town, with their lamps already lit
      piece(box(7, 4.2, 6), lime, [-6, 2.1, s * 8.4]), piece(box(7.2, .8, 6.2), s > 0 ? '#2c5fa8' : '#b8455a', [-6, .4, s * 8.4]), piece(cone(5.3, 2.2, 4), roof, [-6, 5.3, s * 8.4], [0, PI / 4, 0], [1, 1, .9]), piece(box(.12, 1.4, 1.1), '#ffcf70', [-2.46, 2.9, s * 8]), piece(box(.14, 1.5, .5), s > 0 ? '#2c5fa8' : '#b8455a', [-2.42, 2.9, s * 8 + .85]), piece(box(.14, 1.5, .5), s > 0 ? '#2c5fa8' : '#b8455a', [-2.42, 2.9, s * 8 - .85])]),
      piece(box(.16, .95, 4.9), '#5a3420', [0, 4.1, 0]), piece(box(14, .06, 5), '#a98a62', [-7.5, .02, 0])], ix, iz, 0);
    { const m = new T.Mesh(new T.PlaneGeometry(4.7, .8), new T.MeshLambertMaterial({map: signOf('Jardim do Rio de Janeiro')})); m.position.set(ix + .1, ground(ix, iz) + 4.1, iz); m.rotation.y = PI / 2; scene.add(m); }
    lamp(ix + .6, 3.4, iz - 3.2, 2); lamp(ix + .6, 3.4, iz + 3.2, 2);
    // where the carts turn off, up to the Serra: two ruts, a post, and a lamp that somebody keeps lit
    const [rx, rz] = [ROAD.x + 2.6, ROAD.end + 1.5];
    place([piece(rod(.07, .1, 3, 6), '#3a2a2a', [0, 1.5, 0]), piece(box(1.9, .5, .1), '#6a4a34', [-.75, 2.5, .1], [0, .2, .06]), piece(cone(.28, .4, 4), '#6a4a34', [-1.85, 2.46, .3], [0, 0, PI / 2 + .06]), piece(box(.26, .34, .26), '#ff9a5a', [.35, 2.75, 0]), piece(cone(.26, .2, 4), '#3a2a2a', [.35, 3.02, 0], [0, PI / 4, 0]), piece(box(.7, .05, .05), '#3a2a2a', [.2, 3.15, 0])], rx, rz, 0); solids.push({x: rx, z: rz, r: .2});
    lamp(rx + .35, ground(rx, rz) + 2.75, rz, 2.2);
    place([piece(new T.TorusGeometry(.8, .09, 5, 14), '#4a3024', [.9, .75, 0], [0, .3, 0]), piece(box(1.7, .12, 1.1), '#5a3a28', [.9, .5, .7], [.35, .2, 0])], ROAD.x - 3.3, ROAD.end + 2.6, .4);
    // the talking rock: a mound with a mouth, a red light deep down in it, and a bucket that nobody has come back for
    { const {x: hx, z: hz} = HOLE, y = ground(hx, hz), stone = ['#6b5f7c', '#5b506c', '#7a6d8a'], q = random(77), L = [];
      for (let i = 0; i < 15; i++) { const a = i / 14 * PI, k = q(1.3, 1.9); L.push(piece(ball(k, 0), stone[i % 3], [-Math.cos(a) * 3.3, .3 + Math.sin(a) * 3.6, .3 + q(-.2, .4)], [i, i * 2, 0], [1, 1, 1.1])); }
      for (let i = 0; i < 16; i++) L.push(piece(ball(q(2, 3.4), 0), stone[i % 3], [q(-5.5, 5.5), q(-.5, 3.2), q(4.6, 7)], [i, i, i]));
      L.push(piece(new T.CircleGeometry(2.7, 20), '#120814', [0, 1.5, .5], [0, PI, 0], [1.1, 1.15, 1], true), ...[-1.5, -.8, 0, .7, 1.4].map((t, i) => piece(cone(.24, .9 + (i % 2) * .5, 5), '#8a7c9a', [t, 3.5 - Math.abs(t) * .3, .2], [PI, 0, 0])), ...[-1.1, .2, 1.2].map((t, i) => piece(cone(.26, .7 + (i % 2) * .4, 5), '#8a7c9a', [t, .3, .5])));
      const m = new T.Mesh(join(L), new T.MeshLambertMaterial({vertexColors: true, flatShading: true})); m.position.set(hx, y - .3, hz + 1.6); scene.add(m); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) solids.push({x: hx + s * (2.9 + k * 1.1), z: hz + 1.6 + k * .5, r: 1.3});
      place([piece(rod(.3, .22, .46, 9), '#8a5a33', [0, .23, 0]), ...[.1, .38].map(h => piece(rod(.31, .3, .05, 9), '#2a2c38', [0, h, 0])), piece(rod(.27, .27, .02, 9), '#7fd0e6', [0, .44, 0])], hx - 2.3, hz - 1.6, 0); solids.push({x: hx - 2.3, z: hz - 1.6, r: .3});
      const red = lamp; red(hx, y + 1, hz + 1.7, 3.4); lamps[lamps.length - 1].material.color.set('#ff4a2a'); }
    // the way to a village called Cold Water: a sign, a gate of two posts, and a light behind the trees that is not the evening
    const haze = new T.Group(); scene.add(haze);
    { const {x: sx, z: sz} = SMOKE, jz = pathZ(sx) + 3.3; place([piece(rod(.07, .1, 2.6, 6), '#3a2a2a', [0, 1.3, 0]), piece(box(2.7, .62, .1), '#8a5a33', [.2, 2.1, -.06], [0, 0, -.05]), piece(cone(.27, .4, 4), '#8a5a33', [0, 2.62, 0], [PI, 0, 0])], sx - 2.7, jz, 0); solids.push({x: sx - 2.7, z: jz, r: .2});
      const m = new T.Mesh(new T.PlaneGeometry(2.6, .5), new T.MeshLambertMaterial({map: signOf('Água Fria')})); m.position.set(sx - 2.5, ground(sx - 2.7, jz) + 2.1, jz - .13); m.rotation.set(0, PI, .05); scene.add(m);
      place([-1, 1].flatMap(s => [piece(rod(.13, .17, 3.1, 6), '#4a3024', [s * 2.2, 1.5, 0]), piece(box(.1, .5, .5), '#6a4a34', [s * 2.2, .9, -.2])]).concat(piece(rod(.09, .09, 5, 6), '#4a3024', [0, 2.95, 0], [0, 0, PI / 2 + .03]), ...Array.from({length: 14}, (_, i) => piece(ball(.1 + (i % 3) * .05, 0), i % 3 ? '#3a3236' : '#8f8890', [Math.sin(i * 2.7) * 1.8, .04, -2.5 + i * .5], [i, i, 0], [1.6, .3, 1.6]))), sx, sz + 1.4, 0); for (const s of [-1, 1]) solids.push({x: sx + s * 2.2, z: sz + 1.4, r: .3});
      const puff = (x, y, z, size, c, o, add) => { const p = new T.Sprite(new T.SpriteMaterial({map: dotTex, color: c, transparent: true, opacity: o, depthWrite: false, fog: false, blending: add ? T.AdditiveBlending : T.NormalBlending})); p.position.set(x, y, z); p.scale.setScalar(size); haze.add(p); return p; };
      haze.fires = [puff(sx, 5, sz + 17, 26, '#ff6a2a', .75, true), puff(sx - 1, 3, sz + 10, 11, '#ffa04a', .6, true)]; haze.puffs = Array.from({length: 14}, () => puff(sx, -99, sz + 24, 10, '#2b1d2b', .5)); }
    const gx = LENGTH + 1, gz = pathZ(gx);
    place([...[-1, 1].flatMap(s => [piece(box(1.3, 5, 1.3), wall, [0, 2.5, s * 3]), piece(box(1.36, 1.5, 1.36), blue, [0, 1.2, s * 3]), piece(box(1.7, .3, 1.7), roof, [0, 5.1, s * 3]), piece(ball(.42), '#e9c9a0', [0, 5.65, s * 3]), piece(box(.9, 3.2, 9), wall, [0, 1.6, s * 8.1]), piece(box(1.1, .25, 9), roof, [0, 3.3, s * 8.1])]),
      ...Array.from({length: 9}, (_, i) => piece(rod(.045, .045, 3.7, 5), '#1b2436', [0, 1.85, -2 + i * .5])), piece(box(.09, .09, 4.4), '#1b2436', [0, 3.6, 0]), piece(box(.09, .09, 4.4), '#1b2436', [0, .7, 0]), piece(new T.TorusGeometry(2.25, .13, 5, 18, PI), '#1b2436', [0, 4.6, 0], [0, PI / 2, 0]), piece(new T.TorusGeometry(.6, .06, 5, 18), '#f2c21a', [0, 5.6, 0], [0, PI / 2, 0])], gx, gz, 0);
    lamp(gx - .9, 5.7, gz - 3, 2.2); lamp(gx - .9, 5.7, gz + 3, 2.2);
    for (let i = 0; i < 9; i++) { const x = -LENGTH + 12 + i * 12.6, z = pathZ(x) + (i % 2 ? 2.7 : -2.7); place([piece(rod(.05, .07, 1.7, 5), '#3a2a2a', [0, .85, 0]), piece(box(.24, .3, .24), '#ffcf70', [0, 1.8, 0]), piece(cone(.24, .2, 4), '#3a2a2a', [0, 2.05, 0], [0, PI / 4, 0])], x, z, 0); lamp(x, ground(x, z) + 1.8, z, 1.9); }

    // fireflies
    const n = 150, fp = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) { const x = r(-LENGTH, LENGTH), z = pathZ(x) + r(-13, 13); base.push([x, ground(x, z) + r(.4, 3), z, r(0, 9)]); }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
    const flies = new T.Points(fg, new T.PointsMaterial({map: dotTex, color: '#d9ff6a', size: .28, transparent: true, depthWrite: false, blending: T.AdditiveBlending})); flies.frustumCulled = false; scene.add(flies);
    const end = [ROAD.x, ROAD.end];
    return {group: scene, sky, nights: on => { sun.visible = !on; }, name: 'The Jungle Trail', fog: new T.Fog('#6d4468', 14, 78), music: 'jungle', ground, solids,
      doors: [{to: 'town', x: -LENGTH + 1.4, z: pathZ(-LENGTH), r: 4.2, say: 'Go into the town'}, {to: 'school', x: LENGTH - 1, z: pathZ(LENGTH), r: 5, say: 'Enter the school', shut: 'The gate is shut. They only let you in once you have defeated a creature of the jungle.'},
        {to: 'cavern', x: HOLE.x, z: HOLE.z, r: 2.8, say: 'Go into the talking rock', shut: 'Cold air comes out of the rock, and somewhere down there somebody is laughing. You have no reason to go in.'}, {to: 'village', x: SMOKE.x, z: SMOKE.z, r: 2.8, say: 'Take the path to Água Fria', now: () => haze.visible && !haze.thin && 'Follow the smoke', shut: 'A path to some village. First find yourself a bed in the town.'}, {to: 'castle', x: end[0], z: end[1], r: 3.6, say: 'Follow the carts up the Serra', shut: 'Deep ruts lead up into the Serra. You have no reason to follow them yet.'}],
      entry: {'': [-LENGTH + 6, pathZ(-LENGTH + 6), -PI / 2], school: [LENGTH - 6, pathZ(LENGTH - 6), PI / 2], castle: [end[0], end[1] + 5, PI], cavern: [HOLE.x, HOLE.z - 3.4, 0], village: [SMOKE.x, SMOKE.z - 3.4, 0]},
      wild: {count: 9, spot: () => { const x = Math.random() * (2 * LENGTH - 32) - LENGTH + 24; return [x, pathZ(x) + Math.random() * 18 - 9]; }},
      keep(o) { o.x = Math.min(LENGTH - .6, Math.max(-LENGTH + .6, o.x)); const c = pathZ(o.x); o.z = Math.min(c + WIDTH, Math.max(c - WIDTH, o.z)); },
      /** The smoke: none before the third level, thick while the village burns, thin afterwards, and gone when there is nothing left on the hill to overheat. */
      enter(flag, boss, burning) { haze.visible = burning || !!flag('water_saved') && !flag('victory'); haze.thin = !!flag('water_saved'); for (const f of haze.fires) f.visible = !haze.thin; },
      /** For slow tablets. */ thin() { for (const m of small) m.count = Math.ceil(m.count * .4); }, update(t, cam) {
      for (let i = 0; i < n; i++) { const b = base[i], k = b[3]; fp[i * 3] = b[0] + Math.sin(t * .5 + k) * 1.2; fp[i * 3 + 1] = b[1] + Math.sin(t * .9 + k * 2) * .4 - (Math.sin(t * 1.3 + k * 5) > .55 ? 60 : 0); fp[i * 3 + 2] = b[2] + Math.cos(t * .4 + k) * 1.2; }
      fg.attributes.position.needsUpdate = true;
      if (haze.visible) { haze.puffs.forEach((p, i) => { const u = (t * .03 + i / 14) % 1; p.position.set(SMOKE.x - u * 16 + Math.sin(i * 4) * 2, 4 + u * 48, SMOKE.z + 24); p.scale.setScalar(8 + u * 20); p.material.opacity = (haze.thin ? .22 : .8) * Math.min(1, u * 7) * (1 - u); }); haze.fires.forEach((f, i) => { f.material.opacity = .6 + .12 * Math.sin(t * 6 + i) * Math.sin(t * 3.7); }); }
      lamps.forEach((l, i) => { l.material.opacity = .75 + .2 * Math.sin(t * 7 + i * 3) * Math.sin(t * 3.1 + i); });
      sky.position.set(cam.x, 0, cam.z); far.position.set(cam.x * .85, 0, cam.z * .85); sun.position.set(196 + cam.x * .9, 22, -12 + cam.z * .9);
    }};
  }

  return {ELEMENT, SCHOOL, nightfall, random, hero, creature, jungle, biped, beast, serpent, flora, limb, skinOf, piece, join, box, ball, rod, cone, ground, pathZ, shadow, dotTex, LENGTH, WIDTH, HOLE, SMOKE, MODELS};
})();
