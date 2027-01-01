'use strict';
/** What the powers of the six classes look like: wings, a burning figure on the ground, a coin in the air. The rules are in the core, the play in game.js. */
const Powers = (() => {
  const T = THREE, PI = Math.PI;
  /** One line for each class: what it gets that nobody else has. */
  const SAY = {algebra: 'flight', geometry: 'figures drawn on the ground, out of which creatures come to help', analysis: 'doubles of yourself', probability: 'a coin that frightens creatures and heals friends', combinatorics: 'three spells in one', statistics: 'more health, more mana and harder spells'};
  const paint = (color, opacity = 1, more = {}) => new T.MeshBasicMaterial({color, transparent: opacity < 1, opacity, side: T.DoubleSide, depthWrite: opacity === 1, fog: false, ...more});

  /** Two wings of light between the shoulders. */
  function wings(color) {
    const root = new T.Group(), sides = [], tips = new T.Color(color).lerp(new T.Color('#ffffff'), .78), deep = new T.Color(color).lerp(new T.Color('#ffffff'), .25);
    for (const side of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(side * .1, 1.32, .16); root.add(arm); sides.push(arm);
      for (let i = 0; i < 9; i++) {
        const k = i / 8, long = 1.75 - .95 * Math.abs(k - .18), s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(long * .5, .15, long, 0); s.quadraticCurveTo(long * .5, -.13, 0, -.05);
        const f = new T.Mesh(new T.ShapeGeometry(s, 5), paint(i % 2 ? tips : deep, .82)); f.rotation.z = .75 - k * 1.75; f.position.set(k * .12, -k * .26, .012 * i); const half = new T.Group(); half.scale.x = side; half.add(f); arm.add(half);
      }
    }
    return {root, update(t, air, rise) { const beat = air ? Math.sin(t * (rise > 1 ? 13 : 7)) * (rise > 1 ? .55 : .3) : -.9; sides.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.y = s * (air ? -.25 - beat * .8 : -1.15); a.rotation.z = s * (air ? beat * .55 : -.25); }); }};
  }

  /** So many points on a circle, each joined to the step-th next one, in lines of light that lie on the ground. high(x, z) is the height there. */
  function figure(points, step, size, color, high) {
    const root = new T.Group(), made = [], at = i => { const a = i * 2 * PI / points; return [size * Math.sin(a), size * Math.cos(a)]; };
    const ribbon = (line, wide, tone, opacity, over) => {
      const pos = [], idx = []; line.forEach(([x, z], i) => { const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * wide, nz = (bx - ax) / l * wide; for (const s of [-1, 1]) pos.push(x + nx * s, high(x + nx * s, z + nz * s) + over, z + nz * s); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new T.BufferGeometry(), m = new T.MeshBasicMaterial({color: tone, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const mesh = new T.Mesh(g, m); mesh.userData.opacity = opacity; root.add(mesh); made.push(mesh);
    };
    const pair = (line, wide) => { ribbon(line, wide * 2.8, color, .5, .07); ribbon(line, wide, '#9fdcff', .7, .1); };
    pair(Array.from({length: 61}, (_, i) => [size * 1.08 * Math.sin(i * PI / 30), size * 1.08 * Math.cos(i * PI / 30)]), .05);
    for (let i = 0; i < points; i++) { const [ax, az] = at(i), [bx, bz] = at(i + step); pair(Array.from({length: 13}, (_, k) => [ax + (bx - ax) * k / 12, az + (bz - az) * k / 12]), .065); pair(Array.from({length: 13}, (_, k) => [ax + .2 * Math.sin(k * PI / 6), az + .2 * Math.cos(k * PI / 6)]), .04); }
    return {root, free() { for (const m of made) { m.geometry.dispose(); m.material.dispose(); } }, update(t, k) { const p = .8 + .2 * Math.sin(t * 4); for (const m of made) m.material.opacity = m.userData.opacity * k * p; }};
  }

  /** A big gold coin that turns in the air and shows one of its faces when it comes down. */
  function coin() {
    const root = new T.Group(), rim = new T.Mesh(new T.CylinderGeometry(.42, .42, .07, 28), paint('#e0a020')); rim.rotation.x = PI / 2; root.add(rim);
    const face = (word, color) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = color; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.strokeStyle = '#8a5a08'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#6a4206'; x.font = '700 74px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 64, 68); return new T.CanvasTexture(c); };
    [['♥', '#ffe08a', .04, 0], ['!', '#f6c64a', -.04, PI]].forEach(([w, c, z, y]) => { const m = new T.Mesh(new T.CircleGeometry(.42, 28), paint('#ffffff', 1, {map: face(w, c), side: T.FrontSide, transparent: true})); m.position.z = z; m.rotation.y = y; root.add(m); });
    return root;
  }
  return {SAY, wings, figure, coin};
})();
