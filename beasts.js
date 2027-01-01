// Creatures that carry a wizard: their bodies, the places where the wild ones wait, and what is said when one is won.
// They look along -z like everybody else; the origin is on the ground under the saddle.
const Beasts = (() => {
  const T = THREE, PI = Math.PI, {piece, ball, box, rod, cone, limb, skinOf, shadow} = Art, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
  const INK = '#1c1418', LEATHER = '#6d3f1f', GOLD = '#e8b830', CLOTH = '#1f41b4', IVORY = '#fff6dc';
  const Z = new T.Vector3(0, 0, 1);
  /** Lays a flat piece on the skin of an egg-shaped body: middle, half axes, and the direction in which it lies. */
  const stick = (geo, color, at, half, dir, size = [1, 1, 1], spin = 0) => {
    const d = new T.Vector3(...dir).normalize(), n = new T.Vector3(d.x / half[0], d.y / half[1], d.z / half[2]).normalize(), q = new T.Quaternion().setFromUnitVectors(Z, n).multiply(new T.Quaternion().setFromAxisAngle(Z, spin)), e = new T.Euler().setFromQuaternion(q);
    return piece(geo, color, [at[0] + d.x * half[0] * 1.005, at[1] + d.y * half[1] * 1.005, at[2] + d.z * half[2] * 1.005], [e.x, e.y, e.z], size);
  };
  const disc = (r, n = 6) => new T.CircleGeometry(r, n), eye = (x, y, z, c = '#ffd84a', r = .035) => [-1, 1].map(s => piece(ball(r, 0), c, [s * x, y, z], [0, 0, 0], [1, 1, 1], true));
  /** A blanket over the back, a saddle on it, and a girth. */
  const saddle = (W, cy, z = 0, cloth = CLOTH) => [piece(ball(W * 1.07, 2), cloth, [0, cy + .015, z], [0, 0, 0], [1, 1.02, .62]), piece(ball(W * 1.085, 2), GOLD, [0, cy + .01, z], [0, 0, 0], [1, 1.02, .5]), piece(ball(W * 1.1, 2), cloth, [0, cy + .015, z], [0, 0, 0], [1, 1.02, .42]), piece(box(W * 1.1, .09, .5), LEATHER, [0, cy + W * 1.08, z]), piece(box(W * .9, .16, .08), LEATHER, [0, cy + W * 1.15, z - .27], [-.3, 0, 0]), piece(box(W, .15, .08), LEATHER, [0, cy + W * 1.15, z + .28], [.3, 0, 0])];

  /** Anything on four legs with a knee in each. L: length, H: height of the back, W: half the width, t: thickness of a leg. */
  function four(o) {
    const {L, H, W, t = .08} = o, cy = H - W, b = {root: new T.Group(), skin: skinOf(), seat: H + .04, radius: W + .35}, lift = new T.Group(), on = {root: lift, skin: b.skin}; b.root.add(lift, b.shade = shadow(L * .75));
    limb(on, [piece(ball(W * 1.02, 2), o.fur, [0, cy + .01, L * .32], [0, 0, 0], [1, 1.02, 1.25]), piece(ball(W * 1.04, 2), o.fur, [0, cy, -L * .32], [0, 0, 0], [1, 1.1, 1.15]), piece(ball(W * .97, 2), o.fur, [0, cy, 0], [0, 0, 0], [1, .98, L / W * .52]), piece(ball(W * .86, 1), o.belly || o.fur, [0, cy - W * .24, 0], [0, 0, 0], [.95, .84, L / W * .54]), ...saddle(W, cy, o.at || 0, o.cloth), ...(o.onBody ? o.onBody(cy) : [])]);
    const neck = limb(on, o.neck, 0, cy + W * (o.neckUp ?? .45), -L * .44), tail = limb(on, o.tail, 0, cy + W * .55, L * .56), hip = cy - W * .1, up = hip * .52, low = hip - up;
    const leg = (x, z, i) => { const u = limb(on, [piece(ball(t * 1.9, 1), o.fur, [0, 0, 0], [0, 0, 0], [.85, 1.35, 1.15]), piece(rod(t * 1.45, t, up), o.legs || o.fur, [0, -up / 2, 0])], x, hip, z), l = limb({root: u, skin: b.skin}, [piece(ball(t * 1.05, 0), o.legs || o.fur), piece(rod(t * .95, t * .8, low - .05), o.shin || o.legs || o.fur, [0, -low / 2, 0]), ...(o.foot ? o.foot(-low, i) : [piece(rod(t * .95, t * 1.25, .11, 7), o.hoof || INK, [0, -low + .055, -.01])])], 0, -up, 0); return [u, l]; };
    const legs = [leg(-W * .58, -L * .36, 0), leg(W * .58, -L * .36, 1), leg(-W * .58, L * .37, 2), leg(W * .58, L * .37, 3)], also = o.also?.(on, b, cy); let g = 0;
    b.neck = neck;
    b.update = (dt, time, v, air = 0) => {
      g += dt * (v > .2 ? 3 + v * (o.stride || 1.05) : 0); const k = min(1, v / 3), run = min(1, max(0, (v - 4) / 4)), reach = .42 + .3 * run;
      legs.forEach(([u, l], i) => { const p = g + [0, PI, PI, 0][i] * (1 - run) + [0, .55, PI, PI + .55][i] * run; u.rotation.x = air ? (i < 2 ? .75 : -.55) + sin(time * 2 + i) * .08 : sin(p) * reach * k; l.rotation.x = air ? -.95 : -max(0, cos(p)) * 1.15 * k; });
      b.bob = air ? 0 : Math.abs(sin(g)) * .08 * k; lift.position.y = b.bob; lift.rotation.x = air ? 0 : run * sin(g + .4) * .07;
      const graze = b.wild && o.graze ? max(0, sin(time * .35)) ** 2 * o.graze : 0; neck.rotation.x = sin(time * 1.6) * .035 + run * sin(g + 1) * .1 - graze - (b.shy || 0) * .3; neck.rotation.y = b.wild ? sin(time * .5) * .25 + (b.shy || 0) * 1.1 : 0; tail.rotation.set(o.droop ? run * .55 + sin(time * 2) * .05 : sin(time * 1.3) * .12, 0, sin(time * 2.3) * .25);
      also?.(dt, time, v, air, g);
    };
    return b;
  }

  // ---------------------------------------------------------------- cats
  function cat({fur, belly = '#f3e2bd', nose = '#c9605a', eyes = '#ffd84a', marks = () => [], face = [], mane, tuft = fur, thick = 1, ear = fur, cloth}) {
    const L = 1.62, H = 1.2, W = .33;
    return four({L, H, W, t: .088 * thick, fur, belly, stride: .95, cloth, onBody: cy => marks(cy, L, W), foot: y => [piece(ball(.115 * thick, 1), fur, [0, y + .07, -.04], [0, 0, 0], [1, .62, 1.35]), ...[-1, 0, 1].map(i => piece(ball(.035, 0), belly, [i * .055, y + .06, -.18]))],
      neck: [piece(rod(.2, .29, .42, 8), fur, [0, .1, -.12], [-1, 0, 0]), ...(mane ? [piece(ball(.44, 1), mane[0], [0, .2, -.22], [0, 0, 0], [1, 1.12, .75]), piece(ball(.36, 1), mane[1], [0, .22, -.36], [0, 0, 0], [1, 1.1, .6]), piece(ball(.3, 1), mane[0], [0, -.12, -.12], [0, 0, 0], [1, 1.2, .8])] : []),
        piece(ball(.255, 2), fur, [0, .24, -.44], [0, 0, 0], [1, .93, 1]), piece(ball(.135, 1), belly, [0, .15, -.65], [0, 0, 0], [1.15, .82, 1]), piece(ball(.05, 0), nose, [0, .2, -.775], [0, 0, 0], [1.2, .7, .7]), piece(ball(.1, 1), belly, [0, .07, -.6], [0, 0, 0], [1, .6, 1.1]), ...eye(.105, .3, -.655, eyes, .04), ...[-1, 1].flatMap(s => [piece(ball(.095, 1), ear, [s * .17, .45, -.38], [0, 0, 0], [1, 1, .5]), piece(ball(.055, 0), INK, [s * .17, .45, -.43], [0, 0, 0], [1, 1, .3]), piece(box(.2, .012, .012), IVORY, [s * .2, .13, -.68], [0, s * .3, s * .1])]), ...face],
      tail: [piece(rod(.055, .07, .55, 6), fur, [0, -.06, .24], [1.9, 0, 0]), piece(rod(.05, .055, .5, 6), fur, [0, -.06, .7], [1.35, 0, 0]), piece(ball(.085, 0), tuft, [0, .02, .98], [0, 0, 0], [1, 1, 1.5])]});
  }
  /** Rings with a dot in them; the seed makes no two alike. */
  const rosettes = (ink, heart, n, seed) => (cy, L, W) => { const q = Art.random(seed), out = [], at = [0, cy, 0], half = [W * 1.045, W * 1.1, L * .7]; for (let i = 0; i < n; i++) { const a = q(-.3, PI + .3), u = q(-.86, .86), d = [cos(a) * (1 - u * u) ** .5, sin(a) * (1 - u * u) ** .5, u], s = q(.05, .085), w = q(.7, 1.3), e = q(0, 3); if (Math.abs(u) < .24 && a > .15 && a < PI - .15) continue; out.push(stick(disc(s, 5 + i % 3), ink, at, half, d, [w, 1, 1], e), stick(disc(s * .55, 5), heart, at, half.map(h => h * 1.012), d, [w, 1, 1], e)); } return out; };
  const stripes = (ink, n) => (cy, L, W) => Array.from({length: n}, (_, i) => { const z = (i / (n - 1) - .5) * L * 1.15, k = Math.sqrt(1 - (z / (L * .82)) ** 2); return Math.abs(z) < .27 ? [] : [piece(new T.TorusGeometry(W * 1.03 * k, .026, 4, 14, PI * (i % 2 ? .95 : .72)), ink, [0, cy + .01, z], [0, 0, i % 2 ? .07 : .44], [1, 1.08, 1])]; }).flat();

  // ---------------------------------------------------------------- wings
  /** One wing, in two parts: feathers, or leather between fingers. Spread it is about three metres long. */
  function wing(on, skin, s, {arm, near, far, tip}, x, y, z) {
    const feather = (n, len, from, step, c, w = .24) => Array.from({length: n}, (_, i) => piece(box(w, .03, len(i)), i % 2 ? c : near, [s * (from + i * step), -.01 - i * .004, len(i) / 2 - .06], [0, s * (.05 + i * .045), 0]));
    const a = limb({root: on, skin}, [piece(rod(.06, .09, 1.25, 6), arm, [s * .62, 0, 0], [0, 0, s * -PI / 2]), ...feather(6, i => .82 + i * .05, .16, .2, far), ...feather(5, () => .45, .2, .23, arm, .27).map(p => ({...p, at: [p.at[0], .035, p.at[2]]}))], x, y, z);
    const b = limb({root: a, skin}, [piece(rod(.03, .06, .95, 6), arm, [s * .46, 0, .06], [0, s * -.14, s * -PI / 2]), ...feather(8, i => 1.12 + i * .07 - (i > 5 ? (i - 5) * .12 : 0), .05, .15, tip, .19)], s * 1.22, 0, 0);
    return {a, b, s};
  }
  /** Beats in the air, and is folded on the ground. */
  const beat = (wings, open, time, v, climb) => { for (const {a, b, s} of wings) { const f = sin(time * (climb ? 8.5 : 4.2)) * (climb ? .55 : .2) + .12; a.rotation.set(0, s * -1.28 * (1 - open), s * (f * open + .16 * (1 - open))); b.rotation.set(0, s * -.22 * (1 - open), s * (f * .7 * open)); a.scale.setScalar(.72 + .28 * open); } };
  const beak = (y, z, c = '#f2b21a') => [piece(cone(.105, .3, 6), c, [0, y, z], [-PI / 2 - .25, 0, 0], [.85, 1, 1.15]), piece(cone(.05, .16, 5), c, [0, y - .09, z - .13], [PI - .15, 0, 0])];

  const MOUNTS = {
    horse: () => four({L: 1.5, H: 1.46, W: .36, t: .075, fur: '#7a5233', belly: '#8d6442', legs: '#4a2f1e', graze: 1.25, droop: true, cloth: '#b8352a',
      neck: [piece(rod(.15, .27, .82, 8), '#7a5233', [0, .32, -.2], [-.62, 0, 0], [.8, 1, 1]), piece(ball(.2, 1), '#7a5233', [0, .7, -.47], [0, 0, 0], [.76, 1, 1.05]), piece(rod(.155, .1, .44, 7), '#7a5233', [0, .56, -.68], [1.02, 0, 0], [.8, 1, 1]), piece(ball(.105, 1), '#3b2618', [0, .455, -.86], [0, 0, 0], [.95, .95, .9]), piece(box(.05, .3, .02), '#f4e7c3', [0, .66, -.7], [-.55, 0, 0]),
        ...eye(.125, .74, -.58, '#150e0a', .034), ...[-1, 1].map(s => piece(cone(.05, .19, 4), '#5f3e26', [s * .09, .94, -.4], [.1, 0, -s * .2])), ...[0, 1, 2, 3, 4, 5].map(i => piece(box(.055, .3, .2), '#241610', [0, .82 - i * .13, -.29 + i * .085], [-.6 + i * .03, 0, (i % 2 ? .13 : -.1)])), piece(box(.07, .2, .16), '#241610', [0, .9, -.55], [.5, 0, 0]),
        piece(new T.TorusGeometry(.135, .013, 4, 12), LEATHER, [0, .6, -.62], [.55, 0, 0]), piece(new T.TorusGeometry(.175, .013, 4, 12), LEATHER, [0, .72, -.46], [.3, 0, 0])],
      tail: [piece(cone(.12, .95, 6), '#241610', [0, -.42, .16], [PI - .28, 0, 0], [1, 1, .8]), piece(ball(.08, 0), '#241610', [0, 0, .04])]}),
    onca: () => cat({fur: '#e0a238', marks: rosettes('#2a1a10', '#b97722', 74, 41), thick: 1.12, ear: '#c98f2b', tuft: '#2a1a10', eyes: '#c9ff6a', cloth: '#1c7a4a', face: [[-.1, .43, -.6], [.1, .44, -.6], [0, .47, -.52], [-.19, .3, -.52], [.19, .32, -.52], [-.05, .41, -.65], [.06, .4, -.66]].map(p => piece(ball(.03, 0), '#2a1a10', p, [0, 0, 0], [1.2, .8, .6]))}),
    tiger: () => cat({fur: '#e87a22', belly: '#fff2dc', marks: stripes('#1f1410', 11), thick: 1.15, tuft: '#1f1410', eyes: '#d9ff5a', cloth: '#6a2fb0', face: [...[-1, 1].flatMap(s => [0, 1, 2].map(i => piece(box(.13, .026, .03), '#1f1410', [s * (.19 + i * .015), .33 - i * .075, -.55 + i * .03], [0, s * .9, s * (.35 - i * .3)]))), ...[0, 1, 2].map(i => piece(box(.15 - i * .035, .026, .03), '#1f1410', [0, .465 - i * .05, -.53 - i * .055], [-.6, 0, 0]))]}),
    lion: () => cat({fur: '#d9ae58', mane: ['#6d4420', '#93602c'], tuft: '#5a3719', eyes: '#ffcf4a', thick: 1.15, cloth: '#b8352a'}),
    snow_leopard: () => cat({fur: '#dde2e8', belly: '#ffffff', marks: rosettes('#4d5564', '#aab3c0', 66, 7), eyes: '#8fd8ff', ear: '#c3cad3', tuft: '#4d5564', thick: 1.1}),
    elephant: () => {
      const C = '#8a8791', D = '#76727e'; let nose = [], ears = [];
      const b = four({L: 2.05, H: 2.3, W: .72, t: .2, fur: C, belly: D, stride: .6, neckUp: .25, cloth: '#b8352a', foot: y => [piece(rod(.17, .22, .16, 9), D, [0, y + .08, 0]), ...[-1, 0, 1].map(i => piece(ball(.045, 0), '#d8d2c4', [i * .1, y + .06, -.18]))],
        neck: [piece(ball(.5, 2), C, [0, .22, -.32], [0, 0, 0], [.95, 1.08, .95]), piece(ball(.3, 1), C, [0, .6, -.28], [0, 0, 0], [1.35, .8, 1]), piece(ball(.2, 1), '#e2b04a', [0, .62, -.6], [0, 0, 0], [.9, 1.1, .4]), piece(ball(.09, 0), '#c22f3a', [0, .6, -.68]), ...eye(.4, .3, -.62, '#120d10', .05), ...[-1, 1].flatMap(s => [piece(rod(.05, .08, .5, 6), IVORY, [s * .24, -.24, -.78], [1.15, 0, 0]), piece(cone(.05, .38, 6), IVORY, [s * .23, -.27, -1.17], [-1.25, 0, 0])])],
        tail: [piece(rod(.03, .045, .9, 5), D, [0, -.45, .12], [.12, 0, 0]), piece(ball(.08, 0), INK, [0, -.92, .07], [0, 0, 0], [.8, 1.6, .8])]});
      let at = b.neck; for (let i = 0; i < 6; i++) { const r = .19 - i * .021, g = limb({root: at, skin: b.skin}, [piece(rod(r, r - .018, .34, 8), i % 2 ? C : D, [0, -.15, 0]), piece(ball(r * .99, 1), C, [0, 0, 0])], 0, i ? -.3 : -.02, i ? 0 : -.72); nose.push(g); at = g; }
      for (const s of [-1, 1]) ears.push([limb({root: b.neck, skin: b.skin}, [piece(ball(.5, 1), D, [s * .4, -.06, .06], [0, 0, 0], [.95, 1.15, .12]), piece(ball(.38, 1), '#b58f94', [s * .38, -.05, .02], [0, 0, 0], [.9, 1.1, .12])], s * .42, .3, -.22), s]);
      const u = b.update; b.update = (dt, t, v, air) => { u(dt, t, v, air); nose.forEach((g, i) => { g.rotation.x = (i ? .13 : -.12) + sin(t * 1.4 - i * .5) * .09 + (b.shy ? 0 : b.glad || 0) * .42; g.rotation.z = sin(t * .9 - i * .4) * .07; }); for (const [g, s] of ears) g.rotation.y = s * (.45 + sin(t * 1.9) * .22); }; return b;
    },
    camel: () => { const C = '#cfa062', D = '#a87840';
      return four({L: 1.6, H: 1.72, W: .4, t: .082, fur: C, belly: D, legs: '#b98a4e', stride: .8, cloth: '#c23b2e', foot: y => [piece(ball(.13, 1), D, [0, y + .06, -.03], [0, 0, 0], [1, .5, 1.2])],
        onBody: cy => [-1, 1].flatMap(s => [piece(cone(.3, .66, 9), C, [0, cy + .56, s * .62], [s * -.08, 0, 0], [.85, 1, 1]), piece(ball(.12, 1), D, [0, cy + .85, s * .6], [0, 0, 0], [1, .9, 1])]),
        neck: [piece(rod(.13, .22, .62, 8), C, [0, -.02, -.28], [-1.25, 0, 0]), piece(rod(.1, .15, .85, 8), C, [0, .38, -.62], [-.18, 0, 0]), piece(ball(.13, 1), D, [0, -.02, -.52], [0, 0, 0], [1, 1.5, 1]), piece(ball(.17, 1), C, [0, .84, -.74], [0, 0, 0], [.85, .95, 1.25]), piece(rod(.13, .1, .34, 7), C, [0, .77, -.98], [1.3, 0, 0]), piece(ball(.1, 1), D, [0, .71, -1.13], [0, 0, 0], [1, .8, .8]), ...eye(.125, .9, -.82, '#150e0a', .034), ...[-1, 1].flatMap(s => [piece(cone(.045, .13, 4), C, [s * .12, 1, -.64], [0, 0, -s * .5]), piece(ball(.035, 0), ['#e2382a', GOLD][s > 0 ? 1 : 0], [s * .14, .62, -.96])]), piece(ball(.14, 0), D, [0, 1, -.68], [0, 0, 0], [1, .5, 1.1]), piece(new T.TorusGeometry(.125, .016, 4, 10), '#c23b2e', [0, .77, -.96], [.25, 0, 0])],
        tail: [piece(rod(.03, .04, .55, 5), C, [0, -.26, .06], [.1, 0, 0]), piece(ball(.07, 0), INK, [0, -.55, .04], [0, 0, 0], [.8, 1.7, .8])]}); },
    gryphon: () => { const F = '#b98a3e', W_ = '#7a5526', wings = []; let open = 0;
      return four({L: 1.6, H: 1.5, W: .38, t: .095, fur: F, belly: '#dcbf85', stride: .95, cloth: '#1f41b4', at: .06, foot: (y, i) => i < 2 ? [-1, 0, 1].map(k => piece(cone(.035, .24, 5), '#f2b21a', [k * .07, y + .04, -.12], [-PI / 2 - .15, k * -.35, 0])) : [piece(ball(.13, 1), F, [0, y + .07, -.04], [0, 0, 0], [1, .6, 1.3])],
        neck: [piece(rod(.2, .33, .62, 9), '#f0e4c8', [0, .24, -.14], [-.45, 0, 0]), piece(ball(.35, 1), '#e2cf9f', [0, .02, -.08], [0, 0, 0], [1, 1.05, .9]), piece(ball(.23, 2), '#fbf6e8', [0, .6, -.36], [0, 0, 0], [.95, .95, 1.15]), ...beak(.55, -.68), ...eye(.15, .65, -.53, '#ffb52e', .042), ...[-1, 1].flatMap(s => [piece(box(.1, .035, .16), '#d9c08a', [s * .13, .72, -.53], [.2, s * .35, s * -.35]), piece(cone(.055, .27, 4), '#d9c08a', [s * .13, .84, -.24], [.35, 0, -s * .3])]), ...[0, 1, 2, 3].map(i => piece(cone(.09, .26, 4), i % 2 ? '#dcc592' : '#f0e4c8', [0, .62 - i * .16, -.08 + i * .04], [2.2, 0, 0]))],
        tail: [piece(rod(.045, .06, .62, 6), F, [0, -.1, .26], [2, 0, 0]), piece(rod(.04, .045, .5, 6), F, [0, -.02, .74], [1.1, 0, 0]), piece(ball(.12, 0), W_, [0, .14, 1], [0, 0, 0], [1, 1, 1.4])],
        also: (on, b, cy) => { for (const s of [-1, 1]) wings.push(wing(on.root, b.skin, s, {arm: '#94692f', near: '#e2cf9f', far: '#c9a563', tip: '#6b4a22'}, s * .3, cy + .3, -.52)); b.flies = true; return (dt, t, v, air) => { open += ((air ? 1 : v > 6 ? .55 : 0) - open) * min(1, dt * 7); beat(wings, open, t, v, b.climb); }; }}); },
    bald_eagle: () => { const K = '#4a3526', wings = [], b = {root: new T.Group(), skin: skinOf(), seat: 1.5, radius: .7, flies: true}, lift = new T.Group(), on = {root: lift, skin: b.skin}; b.root.add(lift, b.shade = shadow(1.1)); let g = 0, open = 0;
      const trunk = new T.Group(); trunk.position.set(0, 1.08, 0); lift.add(trunk); const body = {root: trunk, skin: b.skin};
      limb(body, [piece(ball(.42, 2), K, [0, 0, 0], [0, 0, 0], [1, .95, 1.7]), piece(ball(.36, 1), '#5d4431', [0, -.08, -.3], [0, 0, 0], [1, 1, 1.1]), ...[0, 1, 2, 3, 4].map(i => piece(box(.26, .035, .85), '#fffaf0', [(i - 2) * .13, .03 - Math.abs(i - 2) * .02, .98], [.06, (i - 2) * .14, 0])), ...saddle(.4, 0, .02, '#1f41b4')]);
      const neck = limb(body, [piece(rod(.2, .32, .5, 9), '#fffaf0', [0, .16, -.12], [-.6, 0, 0]), piece(ball(.25, 2), '#ffffff', [0, .42, -.32], [0, 0, 0], [.95, .95, 1.15]), ...beak(.38, -.66), piece(ball(.1, 0), '#f2b21a', [0, .37, -.57]), ...eye(.16, .47, -.48, '#ffcf3a', .045), ...[-1, 1].map(s => piece(box(.12, .04, .2), '#f3ecd9', [s * .14, .55, -.47], [.15, s * .3, s * -.4])), ...[0, 1, 2, 3, 4].map(i => piece(cone(.09, .26, 4), '#f3ecd9', [(i - 2) * .12, -.05 - (i % 2) * .04, -.05], [2.6, 0, (i - 2) * .2]))], 0, .12, -.5);
      for (const s of [-1, 1]) wings.push(wing(trunk, b.skin, s, {arm: '#3b2a1e', near: '#5d4431', far: '#6d523b', tip: '#2b1e15'}, s * .32, .16, -.3));
      const legs = [-1, 1].map(s => limb(on, [piece(rod(.15, .1, .42, 7), '#3b2a1e', [0, -.16, 0]), piece(rod(.05, .05, .4, 6), '#f2b21a', [0, -.52, 0]), ...[-1, 0, 1].map(k => piece(cone(.04, .3, 5), '#f2b21a', [k * .1, -.73, -.13], [-PI / 2 - .1, k * -.4, 0])), piece(cone(.035, .2, 5), '#f2b21a', [0, -.73, .1], [PI / 2, 0, 0])], s * .2, .78, .06));
      b.neck = neck; b.update = (dt, t, v, air = 0) => { g += dt * (v > .2 ? 3 + v * .9 : 0); const k = min(1, v / 3); open += ((air ? 1 : v > 5 ? .5 : 0) - open) * min(1, dt * 7); legs.forEach((l, i) => { l.rotation.x = air ? -1.25 : sin(g + i * PI) * .6 * k; }); trunk.rotation.x = air ? 0 : .22; b.bob = air ? sin(t * 4.2) * .05 : Math.abs(sin(g)) * .09 * k; lift.position.y = b.bob; neck.rotation.set((air ? -.35 : 0) + sin(t * 1.3) * .05 - (b.shy || 0) * .3, b.wild ? (sin(t * .8) > .3 ? .6 : -.2) + (b.shy || 0) : 0, 0); beat(wings, open, t, v, b.climb); };
      return b; },
    /** No wings: it does not need them, and does not like to be asked. */
    young_dragon: () => { const C = '#2a9470', D = '#17604c', b = {root: new T.Group(), skin: skinOf(), seat: 1.5, radius: .75, flies: true}, N = 15, coils = [], along = []; b.root.add(b.shade = shadow(1.3)); let open = 0;
      const R_ = i => .36 * (i < 2 ? .82 + i * .1 : Math.max(.15, 1 - Math.max(0, i - 4) * .095)), part = i => { const r = R_(i); return limb(b, [piece(ball(r, 1), i % 2 ? C : '#249072', [0, 0, 0], [0, 0, 0], [1, 1, 1.25]), piece(ball(r * .9, 1), '#f0d68a', [0, -r * .22, 0], [0, 0, 0], [.9, .88, 1.28]), piece(cone(r * .3, r * 1.1, 4), '#ff7a3a', [0, r * 1.12, .06], [.5, 0, 0]), ...(i === 3 ? saddle(r, 0, 0, '#c22f3a') : [])]); };
      for (let i = 0; i < N; i++) { along.push(i ? along[i - 1] + Math.min(.4, R_(i) * 1.75) : -1.2); coils.push(part(i)); }
      const fan = limb({root: coils[N - 1], skin: b.skin}, [-1, 0, 1].map(s => piece(cone(.11, .6, 4), s ? '#ff7a3a' : '#ffb04a', [s * .16, 0, .4], [PI / 2, 0, s * -.45])));
      const head = limb(b, [piece(ball(.29, 2), C, [0, .06, -.1], [0, 0, 0], [1, .85, 1.15]), piece(box(.32, .17, .42), C, [0, .02, -.44], [.08, 0, 0]), piece(box(.27, .07, .38), '#f0d68a', [0, -.11, -.4], [.16, 0, 0]), piece(ball(.1, 1), D, [0, .11, -.63], [0, 0, 0], [1.5, .8, .9]), ...eye(.17, .17, -.3, '#fff2a0', .055), ...[-1, 1].flatMap(s => [piece(rod(.018, .035, .5, 5), GOLD, [s * .16, .46, .06], [.6, 0, -s * .35]), piece(rod(.014, .022, .26, 5), GOLD, [s * .27, .55, .08], [-.4, 0, -s * .9]), piece(cone(.07, .3, 4), '#ff7a3a', [s * .28, .06, .1], [1.2, 0, -s * .9]), piece(rod(.008, .018, .75, 4), '#ffd24a', [s * .34, .0, -.52], [.5, 0, s * 1.35]), piece(cone(.02, .09, 4), IVORY, [s * .12, -.08, -.6], [PI, 0, 0])]), ...[0, 1, 2].map(i => piece(cone(.12, .42, 5), i % 2 ? '#ffb04a' : '#ff7a3a', [(i - 1) * .14, .2, .22], [1.9, 0, 0])),
        piece(ball(.085, 1), '#eafff6', [0, -.27, -.3], [0, 0, 0], [1, 1, 1], true)]), legs = [-1, 1].flatMap(s => [2, 7].map(i => [limb({root: coils[i], skin: b.skin}, [piece(rod(.09, .06, .42, 6), D, [0, -.2, 0]), ...[-1, 0, 1].map(k => piece(cone(.03, .17, 4), GOLD, [k * .06, -.43, -.07], [-PI / 2 - .5, k * -.3, 0]))], s * R_(i) * .8, -.12, 0), i, s]));
      b.neck = head; b.update = (dt, t, v, air = 0) => { open += ((air || v > 1 ? 1 : 0) - open) * min(1, dt * 4); const w = .1 + .12 * open, sp = 2 + v * .25;
        coils.forEach((c, i) => { const far = max(0, Math.abs(i - 3) - .5), z = along[i], curl = (1 - open) * max(0, i - 5); c.position.set(sin(t * sp * .5 - i * .55) * w * far * .5 + curl * curl * .055, 1.06 + (i < 3 ? (3 - i) * .15 : 0) + cos(t * sp * .5 - i * .55) * w * min(1, far) * .7 - curl * .085, z - curl * curl * .03); });
        coils.forEach((c, i) => { const p = coils[max(0, i - 1)], q = coils[min(N - 1, i + 1)], dx = p.position.x - q.position.x, dy = p.position.y - q.position.y, dz = p.position.z - q.position.z; c.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(-dx, -dz), 0); });
        const n = coils[0].position; head.position.set(n.x, n.y + .16, n.z - .3); head.rotation.set((b.climb ? .2 : 0) - (b.shy || 0) * .3 + sin(t * 1.2) * .05, b.wild ? sin(t * .6) * .35 + (b.shy || 0) : 0, 0); fan.rotation.y = sin(t * 3) * .3; for (const [l, i, s] of legs) l.rotation.x = -.5 * open + sin(t * 3 + i + s) * .15; b.bob = sin(t * 1.8) * .04; };
      return b; }
  };

  // ---------------------------------------------------------------- where the wild ones wait: x, z, and where they look
  const DENS = {
    trail: {onca: [-34, -7.6, 2.7]}, town: {horse: [8, -7, -2.5]}, india: {elephant: [-34, -16, 2.4], tiger: [-34, 28, .3]}, egypt: {camel: [-30, 18, .64]},
    usa: {bald_eagle: [-30, 18, .6]}, europe: {gryphon: [-36, 16, .5]}, china: {young_dragon: [-22, -18, 2.2]}, japan: {young_dragon: [-34, 18, .5]}, africa: {lion: [40.4, 27.6, .7]}, greece: {gryphon: [44, 28, .7]}, russia: {snow_leopard: [43, 27, .7]}, mesopotamia: {camel: [43, -28, 2.6]}
  };

  /** What the grimoire says before the first proof, what the creature does after a wrong one, and what happens at the end. */
  const WORDS = {
    horse: ['The barge brought it from Marajó for one of the barons. It has already broken two gates, politely. It wants to know whom it is carrying.', 'It walks once around you and stands where it stood before.', 'It puts its forehead against your shoulder and leans until you have to take a step. Then it takes the same step.'],
    onca: ['Do not say that the spots are all the same. She can hear you. Three hard ones, and speak clearly.', 'She yawns. She has a great many teeth, and she shows you each of them.', 'She gets up, stretches, and lies down again with her back turned to you, at exactly the height of a saddle.'],
    elephant: ['He has seen every proof that was ever done on this coast, and he remembers which ones had holes in them. Leave no holes.', 'He shakes his head slowly. The ears take a moment longer to arrive.', 'He bends one knee and makes a step of it for you. He will remember this too.'],
    tiger: ['Walk up slowly. She does not mind a mistake. She minds a mistake that is said with confidence.', 'Her tail moves once to the left. It does not move back.', 'She lets out a long breath through her nose. In a tiger that is a signature.'],
    lion: ['Everything here moves except him. Go to where he is, and stay.', 'He closes his eyes until you have finished being wrong.', 'He stands up. For the first time today, something else is the fixed point.'],
    camel: ['A camel with two humps, a long way from home. A merchant from the east lost it in a bet about averages. It has not forgiven the average.', 'It spits. A little to the left of you: that was a warning.', 'It folds itself up, front, back, and front again, and waits between its two maxima.'],
    snow_leopard: ['If you can see it, it has already decided to let you. Do not waste that.', 'There is only snow there now. Wait a moment.', 'You feel its breath on your hand before you see that it has come.'],
    bald_eagle: ['It has been watching you since the bridge. It only comes down for something that goes straight to the point.', 'It looks past you at something four miles away, which is more interesting.', 'It opens one wing along the ground, and you walk up it.'],
    gryphon: ['Half of it wants a proof from the air, and half of it wants one from the ground. Satisfy both halves. Bow first.', 'The eagle turns its head away. The lion sits down.', 'It bows, first in front and then behind. You bow too, and you are the one who straightens up first.'],
    young_dragon: ['Two hundred years old, and shy about it. Do not look at the pearl. Five hard ones, and it will count them.', 'It coils once more around its pearl, and there is one coil less to talk to.', 'It lets go of the pearl for a moment, so that you can see that it can. Then it lowers its neck.']
  };
  /** How high everything in a land is, seen from above: whoever flies passes over what is lower, and can sit on it. */
  function skyline(gl, group) {
    const X = -66, Z = -48, W_ = 272, H_ = 192, STEP = .5, HIGH_ = 60, cam = new T.OrthographicCamera(-W_ * STEP / 2, W_ * STEP / 2, H_ * STEP / 2, -H_ * STEP / 2, .1, 80), to = new T.WebGLRenderTarget(W_, H_), scene = new T.Scene(), was = group.parent, hidden = [], before = gl.getRenderTarget(), px = new Uint8Array(W_ * H_ * 4), clear = gl.getClearColor(new T.Color()).clone(), alpha = gl.getClearAlpha();
    cam.position.set(X + W_ * STEP / 2, HIGH_, Z + H_ * STEP / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld();
    group.traverse(o => { const m = o.material; if (o.visible && (o.isSprite || o.isPoints || o.isLine || m && !Array.isArray(m) && (m.transparent || m.side === T.BackSide || m.depthWrite === false))) { o.visible = false; hidden.push(o); } });
    scene.overrideMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, side: T.DoubleSide}); scene.add(group); gl.setRenderTarget(to); gl.setClearColor('#fff', 1); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(to, 0, 0, W_, H_, px); gl.setRenderTarget(before); gl.setClearColor(clear, alpha);
    was?.add(group); for (const o of hidden) o.visible = true; to.dispose(); scene.overrideMaterial.dispose();
    const top = new Float32Array(W_ * H_); for (let i = 0; i < top.length; i++) { const d = (px[i * 4] / 16777216 + px[i * 4 + 1] / 65536 + px[i * 4 + 2] / 256 + px[i * 4 + 3]) / 256; top[i] = d > .99 ? -99 : HIGH_ - .1 - d * 79.9; }
    const at = (x, z) => { const i = Math.floor((x - X) / STEP), j = H_ - 1 - Math.floor((z - Z) / STEP); return i < 0 || j < 0 || i >= W_ || j >= H_ ? -99 : top[j * W_ + i]; };
    return (x, z, r = .7) => max(at(x, z), at(x + r, z), at(x - r, z), at(x, z + r), at(x, z - r));
  }
  /** A body for a mount, or null. */
  const mount = id => MOUNTS[id]?.() || null;
  return {MOUNTS, DENS, WORDS, mount, skyline};
})();
if (typeof module !== 'undefined') module.exports = Beasts;
