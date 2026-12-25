// Трёхмерные модели из скруглённых кубиков и картинки-значки, снятые с этих же моделей.
const geoCache = {}, matCache = {};
function roundBox(w, h, d, r = .06) {
  const key = [w, h, d, r].join(); if (geoCache[key]) return geoCache[key];
  r = Math.min(r, w / 2, h / 2, d / 2); const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, s = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = [0, 0, 0];
  const map = (t, half) => { const i = Math.round((t + .5) * 5); return [-half, -half + r * .35, -half + r, half - r, half - r * .35, half][i]; };
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)]; let L = 0;
    for (let k = 0; k < 3; k++) { v[k] = map(c[k], s[k]); q[k] = Math.max(-s[k] + r, Math.min(s[k] - r, v[k])); L += (v[k] - q[k]) ** 2; }
    L = Math.sqrt(L) || 1; const u = v.map((a, k) => (a - q[k]) / L); p.setXYZ(i, q[0] + u[0] * r, q[1] + u[1] * r, q[2] + u[2] * r); n.setXYZ(i, u[0], u[1], u[2]);
  }
  return geoCache[key] = g;
}
function mat(c, o = {}) { const k = c + JSON.stringify(o); return matCache[k] || (matCache[k] = o.basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, ...o })); }
function bx(parent, w, h, d, c, x, y, z, r, o) { const m = new THREE.Mesh(roundBox(w, h, d, r), mat(c, o)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
function shade(hex, k) { const c = new THREE.Color(hex); k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#fff'), k); return '#' + c.getHexString(); }
function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function eyes(head, y, z, gap, s = 1, c = '#22293f') { const list = []; for (const k of [-1, 1]) { const e = pivot(head, k * gap, y, z); bx(e, .1 * s, .15 * s, .05, c, 0, 0, 0, .04); bx(e, .04 * s, .045 * s, .03, '#fff', .018 * s, .035 * s, .025, .01, { emissive: '#888' }); list.push(e); } return list; }

// Герой смотрит в сторону +z, ноги на высоте 0.
function makeHero(h) {
  const g = new THREE.Group(), c = h.color, dark = shade(c, -.22), light = shade(c, .72), k = h.kind;
  const legs = [-1, 1].map(s => { const l = pivot(g, s * .15, .32, 0); bx(l, .2, .34, .24, k === 'kid' ? '#3b6bd6' : dark, 0, -.15, 0, .06); bx(l, .22, .12, .32, k === 'robot' || k === 'knight' ? '#5b6782' : k === 'kid' ? '#e8483f' : dark, 0, -.26, .04, .05); return l; });
  const shirt = k === 'kid' ? '#37b98b' : c; bx(g, .54, .46, .36, shirt, 0, .52, 0, .12);
  if (k !== 'robot' && k !== 'kid' && k !== 'knight') bx(g, .34, .32, .06, light, 0, .5, .17, .03);
  const arms = [-1, 1].map(s => { const a = pivot(g, s * .33, .68, 0); bx(a, .15, .36, .18, shirt, 0, -.14, 0, .06); bx(a, .16, .13, .19, k === 'kid' ? c : light, 0, -.3, 0, .05); return a; });
  const head = pivot(g, 0, .74, 0), m = (...a) => bx(head, ...a); m(.76, .62, .62, c, 0, .31, 0, .16);
  let ey = .34, ez = .3;
  if (k === 'fox') { for (const s of [-1, 1]) { m(.2, .28, .1, c, s * .26, .68, 0, .05); m(.1, .16, .04, '#3b2a2a', s * .26, .68, .045, .02); m(.24, .22, .06, '#fff6ea', s * .22, .17, .29, .03); } m(.3, .18, .2, '#fff6ea', 0, .18, .36, .07); m(.1, .08, .06, '#2c2230', 0, .25, .46, .03); const t = pivot(g, 0, .42, -.18); t.rotation.x = -.7; bx(t, .24, .24, .5, c, 0, 0, -.22, .1); bx(t, .2, .2, .2, '#fff6ea', 0, 0, -.5, .09); }
  if (k === 'cat') { for (const s of [-1, 1]) { m(.18, .2, .12, c, s * .25, .66, 0, .04); m(.09, .11, .04, '#ffb1c4', s * .25, .65, .055, .02); m(.16, .02, .02, '#fff', s * .32, .18, .31, .005); } m(.24, .14, .08, light, 0, .17, .31, .04); m(.07, .05, .04, '#ff7f9f', 0, .23, .35, .02); const t = pivot(g, 0, .4, -.18); t.rotation.x = .6; bx(t, .1, .5, .1, dark, 0, .2, 0, .05); }
  if (k === 'bunny') { for (const s of [-1, 1]) { const e = pivot(head, s * .17, .58, 0); e.rotation.z = -s * .12; bx(e, .17, .52, .12, c, 0, .22, 0, .06); bx(e, .08, .36, .04, '#ffb1c4', 0, .22, .05, .02); } m(.12, .1, .05, '#ff7f9f', 0, .23, .31, .03); m(.12, .1, .04, '#fff', 0, .1, .31, .01); bx(g, .22, .22, .2, '#fff', 0, .42, -.24, .1); }
  if (k === 'bear') { for (const s of [-1, 1]) { m(.22, .22, .12, c, s * .3, .6, 0, .09); m(.12, .12, .04, light, s * .3, .6, .05, .02); } m(.34, .24, .14, light, 0, .18, .33, .07); m(.13, .09, .06, '#2c2230', 0, .26, .41, .03); }
  if (k === 'robot') { m(.6, .34, .06, '#1f2b46', 0, .32, .3, .06); m(.05, .2, .05, '#8b97ad', 0, .7, 0, .02); m(.13, .13, .13, '#ff5b5b', 0, .84, 0, .06, { emissive: '#a02020' }); for (const s of [-1, 1]) m(.1, .22, .22, '#8b97ad', s * .42, .32, 0, .04); bx(g, .24, .16, .05, '#ffd23e', 0, .55, .18, .03, { emissive: '#806000' }); }
  if (k === 'dino') { for (let i = 0; i < 4; i++) bx(i < 2 ? head : g, .1, .2, .2, '#ffb03e', 0, i < 2 ? .62 - i * .2 : .76 - (i - 1) * .16, i < 2 ? -.12 - i * .22 : -.2, .04); m(.46, .24, .22, light, 0, .16, .36, .1); for (const s of [-1, 1]) m(.05, .05, .03, dark, s * .1, .24, .46, .01); const t = pivot(g, 0, .34, -.16); bx(t, .28, .24, .3, c, 0, 0, -.12, .1); bx(t, .18, .16, .3, c, 0, -.03, -.36, .07); }
  if (k === 'kid') { m(.82, .24, .7, '#7a4a2b', 0, .56, -.02, .1); m(.8, .4, .24, '#7a4a2b', 0, .36, -.24, .1); m(.16, .04, .03, '#c2514a', 0, .13, .31, .01); for (const s of [-1, 1]) m(.1, .06, .03, '#ffab9a', s * .25, .18, .3, .01); }
  if (k === 'knight') { m(.82, .3, .68, shade(c, .15), 0, .52, 0, .12); m(.12, .5, .08, shade(c, .15), 0, .3, .31, .03); m(.6, .16, .05, '#26304a', 0, .34, .3, .03); m(.1, .3, .34, '#ff5b5b', 0, .8, -.05, .05); bx(g, .12, .3, .05, '#ff5b5b', 0, .54, .18, .02); bx(g, .3, .1, .05, '#ff5b5b', 0, .56, .18, .02); }
  g.eyes = eyes(head, ey, ez + (k === 'robot' ? .035 : .01), .17, 1, k === 'robot' || k === 'knight' ? '#9ff5ff' : undefined);
  if (h.wear === 'crown') { m(.5, .12, .5, '#ffd23e', 0, .67, 0, .03, { emissive: '#604800' }); for (const [x, z] of [[-.2, .2], [.2, .2], [0, .22], [-.2, -.2], [.2, -.2]]) m(.1, .16, .08, '#ffd23e', x, .78, z, .03, { emissive: '#604800' }); m(.08, .08, .04, '#ff4a6b', 0, .68, .25, .02); }
  if (h.wear === 'cap') { m(.8, .2, .66, '#3b7cf2', 0, .62, 0, .09); m(.6, .06, .3, '#ffd23e', 0, .55, .42, .03); }
  if (h.wear === 'cape') { const p = pivot(g, 0, .74, -.2); p.rotation.x = .18; bx(p, .6, .62, .05, '#f0415a', 0, -.3, 0, .03); bx(g, .5, .08, .42, '#ffd23e', 0, .74, 0, .03); g.cape = p; }
  if (h.wear === 'bag') { bx(g, .42, .42, .22, '#8a5cf0', 0, .54, -.28, .08); bx(g, .28, .16, .06, '#ffd23e', 0, .48, -.4, .03); }
  if (h.shot && h.shot !== 'none') { const p = pivot(arms[1], 0, -.34, 0); p.rotation.x = Math.PI / 2; makeBlaster(p, h.shot); g.aim = true; }
  if (h.ride === 'car') { const c = pivot(g, 0, 0, 0); bx(c, 1.05, .34, 1.7, '#ff4a4a', 0, .32, 0, .14); bx(c, .8, .16, .5, '#ffd23e', 0, .5, .56, .07); bx(c, .9, .4, .14, '#c92f3a', 0, .62, -.68, .06); for (const x of [-1, 1]) { for (const z of [-.52, .52]) { bx(c, .2, .42, .42, '#2a3350', x * .54, .22, z, .12); bx(c, .06, .18, .18, '#fff', x * .64, .22, z, .05); } bx(c, .2, .14, .06, '#fff3a8', x * .32, .36, .86, .03, { emissive: '#806a20' }); } legs.forEach(l => l.visible = false); g.car = c; }
  if (h.ride === 'jet') { for (const s of [-1, 1]) { bx(g, .2, .46, .2, '#dfe6f2', s * .14, .56, -.3, .08); bx(g, .16, .12, .16, '#ff5b5b', s * .14, .82, -.3, .06); bx(g, .12, .16, .12, '#ffb03e', s * .14, .26, -.3, .05, { emissive: '#a04000' }); } }
  g.legs = legs; g.arms = arms; g.head = head; return g;
}
// Игрушечный метатель, смотрит в сторону +z
function makeBlaster(p, k) { const c = SHOTS[k].c; bx(p, .16, .2, .42, '#ffb21f', 0, 0, .1, .06); bx(p, .12, .12, .26, c, 0, .02, .4, .05); bx(p, .2, .2, .08, '#ff7a2a', 0, .02, .52, .03); bx(p, .2, .24, .24, c, 0, .2, .06, .1, { emissive: k === 'snow' ? '#445' : '#222' }); bx(p, .1, .2, .12, '#5b6782', 0, -.16, 0, .04); }
function animHero(g, t, speed, air) {
  const s = Math.min(1, speed / 4), a = Math.sin(t * 11) * .8 * s;
  g.legs[0].rotation.x = air ? .5 : a; g.legs[1].rotation.x = air ? -.4 : -a; g.arms[0].rotation.x = air ? -2.6 : -a; g.arms[1].rotation.x = g.aim ? -1.5 : air ? -2.6 : a; if (g.car) g.arms[0].rotation.x = -1.1;
  g.head.position.y = .74 + Math.sin(t * 2.4) * .012; const b = (t % 3.4) < .12 ? .1 : 1; g.eyes.forEach(e => e.scale.y = b); if (g.cape) g.cape.rotation.x = .18 + s * .6 + Math.sin(t * 8) * .08 * s;
}

function makeThing(t) {
  const g = new THREE.Group(), gold = { emissive: '#7a5200' }, m = (...a) => bx(g, ...a);
  if (t === 'coin') { const c = pivot(g, 0, .5, 0), cyl = (r, d, col) => { const k = r + ',' + d, me = new THREE.Mesh(geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(r, r, d, 22)), mat(col, gold)); me.rotation.x = Math.PI / 2; me.castShadow = true; c.add(me); }; cyl(.3, .1, '#ffb91f'); cyl(.22, .14, '#ffdb4d'); bx(c, .08, .22, .17, '#ffb91f', 0, 0, 0, .02, gold); g.spin = c; }
  if (t === 'flag') { m(.7, .14, .7, '#e8483f', 0, .07, 0, .05); m(.09, 1.7, .09, '#5b6782', 0, .9, 0, .03); const f = pivot(g, .04, 1.45, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bx(f, .17, .17, .05, (i + j) % 2 ? '#22293f' : '#fff', .1 + i * .165, .1 - j * .165, 0, .01); m(.16, .16, .16, '#ff5b5b', 0, 1.8, 0, .07); g.wave = f; }
  if (t === 'heart') { const c = pivot(g, 0, .5, 0), e = { emissive: '#7a1020' }; for (const s of [-1, 1]) { const q = bx(c, .3, .46, .2, '#ff4a6b', s * .1, .02, 0, .14, e); q.rotation.z = -s * .74; } g.spin = c; }
  if (t === 'key') { const c = pivot(g, 0, .5, 0); bx(c, .3, .3, .1, '#ffcf33', 0, .2, 0, .08, gold); bx(c, .12, .12, .12, '#7a5200', 0, .2, 0, .02); bx(c, .1, .42, .08, '#ffcf33', 0, -.12, 0, .03, gold); bx(c, .14, .08, .08, '#ffcf33', .1, -.28, 0, .02, gold); bx(c, .1, .08, .08, '#ffcf33', .09, -.14, 0, .02, gold); g.spin = c; }
  if (t === 'door') { const d = pivot(g, -.46, 0, 0); bx(d, .92, 1.94, .18, '#c4552d', .46, .98, 0, .05); for (const y of [.5, 1.4]) bx(d, .64, .6, .22, '#e0703f', .46, y, 0, .05); bx(d, .14, .2, .3, '#ffcf33', .78, .98, 0, .04, gold); g.hinge = d; }
  if (t === 'spring') { m(.86, .14, .86, '#5b6782', 0, .07, 0, .05); for (let i = 0; i < 3; i++) m(.5 - i * .04, .07, .5 - i * .04, i % 2 ? '#cfd7e6' : '#96a2ba', 0, .18 + i * .08, 0, .03); m(.84, .13, .84, '#ff5b8e', 0, .44, 0, .06); m(.5, .05, .5, '#fff', 0, .5, 0, .02); }
  if (t === 'portal') { for (const s of [-1, 1]) m(.16, 1.6, .24, '#7c4dff', s * .42, .8, 0, .06); m(1, .18, .26, '#7c4dff', 0, 1.62, 0, .06); m(1, .12, .4, '#5b36c9', 0, .06, 0, .05); const p = bx(g, .7, 1.46, .06, '#8ff0ff', 0, .82, 0, .02, { emissive: '#2a9fc0', transparent: true, opacity: .75 }); g.pulse = p; }
  if (t === 'spikes') { m(.92, .1, .92, '#66708a', 0, .05, 0, .03); for (const [x, z] of [[-.25, -.25], [.25, -.25], [0, 0], [-.25, .25], [.25, .25]]) { const c = new THREE.Mesh(geoCache.cone || (geoCache.cone = new THREE.ConeGeometry(.14, .46, 8)), mat('#e4e9f3')); c.position.set(x, .32, z); c.castShadow = true; g.add(c); } }
  if (t === 'start') { m(.94, .1, .94, '#2fc48d', 0, .05, 0, .04); for (const s of [-1, 1]) { const a = m(.16, .06, .46, '#fff', s * .12, .12, .02, .02); a.rotation.y = s * .75; } }
  if (t === 'walker') { const b = pivot(g, 0, 0, 0); bx(b, .84, .7, .74, '#9a5cff', 0, .4, 0, .2); bx(b, .66, .1, .06, '#5b2bb8', 0, .24, .35, .03); for (const s of [-1, 0, 1]) bx(b, .1, .1, .05, '#fff', s * .18, .25, .37, .02); for (const s of [-1, 1]) { bx(b, .24, .26, .08, '#fff', s * .19, .52, .35, .08); bx(b, .1, .13, .05, '#22293f', s * .17, .5, .4, .03); bx(b, .12, .26, .12, '#ffb03e', s * .28, .84, 0, .05).rotation.z = -s * .35; bx(b, .24, .16, .34, '#6f35d6', s * .22, .07, .04, .06); } g.squash = b; }
  if (t === 'chaser') { const b = pivot(g, 0, 0, 0); bx(b, .8, .8, .7, '#ff4f4f', 0, .52, 0, .24); for (const s of [-1, 1]) { bx(b, .22, .22, .08, '#fff', s * .18, .6, .33, .07); bx(b, .09, .11, .05, '#22293f', s * .15, .58, .38, .03); const w = bx(b, .3, .08, .06, '#8e1420', s * .18, .76, .36, .03); w.rotation.z = -s * .4; bx(b, .24, .16, .36, '#b81f2e', s * .2, .08, .05, .06); bx(b, .14, .3, .14, '#ffd23e', s * .24, .98, 0, .05).rotation.z = -s * .3; } bx(b, .4, .1, .06, '#8e1420', 0, .34, .34, .03); g.squash = b; }
  if (t === 'chick') { m(.56, .5, .52, '#ffdc4a', 0, .36, 0, .18); m(.44, .4, .4, '#ffe570', 0, .72, .04, .15); m(.16, .1, .16, '#ff8a2a', 0, .68, .29, .04); m(.1, .14, .1, '#ff5b5b', 0, .95, .02, .04); for (const s of [-1, 1]) { m(.1, .28, .32, '#f7c52b', s * .3, .38, 0, .05); m(.1, .12, .16, '#ff8a2a', s * .13, .06, .04, .03); } eyes(g, .77, .25, .11, .75); }
  if (t === 'cat') { m(.4, .36, .56, '#ff9f55', 0, .34, -.06, .13); m(.54, .46, .44, '#ffac69', 0, .72, .16, .14); for (const s of [-1, 1]) { m(.15, .16, .1, '#ff9f55', s * .18, .98, .14, .04); m(.12, .2, .12, '#fff0e0', s * .12, .1, .12, .04); m(.12, .2, .12, '#fff0e0', s * .12, .1, -.24, .04); } m(.2, .12, .06, '#fff0e0', 0, .63, .38, .03); m(.06, .05, .04, '#ff7f9f', 0, .68, .41, .02); m(.1, .44, .1, '#ff9f55', 0, .62, -.38, .05).rotation.x = -.3; eyes(g, .78, .375, .13, .85); }
  if (t === 'owl') { m(.6, .74, .5, '#8a6242', 0, .44, 0, .2); m(.38, .44, .06, '#f0d9b5', 0, .34, .25, .03); for (const s of [-1, 1]) { m(.26, .26, .08, '#fff', s * .14, .66, .24, .1); m(.12, .28, .36, '#6d4a30', s * .33, .42, 0, .06); m(.14, .16, .1, '#6d4a30', s * .2, .88, .05, .04); m(.12, .08, .14, '#ffb03e', s * .13, .05, .1, .03); } m(.1, .12, .1, '#ffb03e', 0, .56, .3, .04); eyes(g, .66, .29, .14, .8); }
  if (t === 'target') { m(.1, .5, .1, '#8d5a34', 0, .25, 0, .03); m(.5, .08, .4, '#8d5a34', 0, .04, 0, .03); const c = pivot(g, 0, .85, 0), cyl = (r, d, col) => { const k = 't' + r, me = new THREE.Mesh(geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(r, r, d, 24)), mat(col)); me.rotation.x = Math.PI / 2; me.castShadow = true; c.add(me); }; cyl(.46, .1, '#ff4a4a'); cyl(.34, .13, '#fff'); cyl(.22, .16, '#ff4a4a'); cyl(.1, .19, '#ffd23e'); g.turn = 1; }
  if (t === 'crystal') { m(.8, .16, .8, '#5b6782', 0, .08, 0, .05); const c = pivot(g, 0, .9, 0), o = new THREE.Mesh(geoCache.octa || (geoCache.octa = new THREE.OctahedronGeometry(.5)), mat('#4ff0ff', { emissive: '#1c7fa8' })); o.scale.y = 1.4; o.castShadow = true; c.add(o); g.spin = c; g.spinY = .95; }
  if (t === 'nest') { m(1.1, .4, 1.1, '#6d4a9a', 0, .2, 0, .16); m(.9, .5, .9, '#875fc0', 0, .55, 0, .2); m(.6, .12, .6, '#2b1748', 0, .8, 0, .05); for (const s of [-1, 1]) { m(.16, .4, .16, '#ffb03e', s * .42, .8, .3, .06); m(.16, .4, .16, '#ffb03e', s * .42, .8, -.3, .06); m(.16, .16, .06, '#fff', s * .2, .55, .45, .05); m(.07, .08, .04, '#22293f', s * .2, .54, .49, .02); } }
  if (t === 'gate') { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m(.22, .48, .22, i % 2 ? '#fff' : '#ff5b2a', s * 1.5, .24 + i * .46, 0, .05); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) m(.4, .22, .16, (i + j) % 2 ? '#fff' : '#22293f', -1.4 + i * .4, 2.3 + j * .22, 0, .02); }
  if (t === 'rival') { const h = makeHero({ kind: 'bear', color: '#7c4dff', wear: 'none', ride: 'car' }); h.car.children[0].material = mat('#2f7df0'); g.add(h); }
  if (t === 'ball') { const b = pivot(g, 0, .38, 0), o = new THREE.Mesh(geoCache.ball || (geoCache.ball = new THREE.SphereGeometry(.38, 20, 14)), mat('#fff')); o.castShadow = true; b.add(o); for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) bx(b, x ? .06 : .22, y ? .06 : .22, z ? .06 : .22, '#22293f', x * .355, y * .355, z * .355, .03); g.roll = b; }
  if (t === 'goal') { for (const s of [-1, 1]) { m(.14, 2, .14, '#ff5b2a', s * 1.6, 1, 0, .05); m(.1, .1, 1, '#b4c3dd', s * 1.6, .08, -.5, .03); } m(3.34, .14, .14, '#ff5b2a', 0, 2, 0, .05); for (let i = -4; i < 5; i++) m(.04, 1.9, .04, '#b4c3dd', i * .38, .95, -.9, .01); for (let i = 0; i < 5; i++) m(3.2, .04, .04, '#b4c3dd', 0, .1 + i * .45, -.9, .01); }
  if (t === 'bot') { m(.7, .16, .7, '#5b6782', 0, .1, 0, .06); m(.4, .3, .4, '#8b97ad', 0, .3, 0, .08); m(.8, .6, .66, '#ffb21f', 0, .74, 0, .16); m(.62, .24, .08, '#22293f', 0, .8, .32, .04); m(.24, .24, .4, '#5b6782', 0, .52, .42, .08); m(.06, .24, .06, '#5b6782', 0, 1.14, 0, .02); m(.14, .14, .14, '#ff5b5b', 0, 1.28, 0, .06, { emissive: '#a02020' }); eyes(g, .81, .37, .15, .8, '#9ff5ff'); g.turn = 1; }
  if (t === 'boss') { const b = pivot(g, 0, 0, 0); b.scale.setScalar(2); bx(b, .96, .8, .84, '#e23a7a', 0, .48, 0, .24); bx(b, .7, .16, .06, '#7a1040', 0, .3, .41, .03); for (const s of [-1, 0, 1]) { bx(b, .12, .12, .05, '#fff', s * .2, .33, .43, .02); bx(b, .16, .18, .16, '#ffd23e', s * .24, .96, 0, .04, { emissive: '#604800' }); } bx(b, .66, .1, .5, '#ffd23e', 0, .88, 0, .04, { emissive: '#604800' }); for (const s of [-1, 1]) { bx(b, .24, .24, .08, '#fff', s * .22, .62, .41, .08); bx(b, .1, .12, .05, '#22293f', s * .19, .6, .46, .03); bx(b, .28, .16, .4, '#b3245c', s * .26, .08, .05, .06); } g.squash = b; g.big = 2; }
  return g;
}

// ---- Текстура кубиков ----
const TILE = 64;
function drawTile(c, x, y, b, top) {
  let s = 7 + b.id * 13 + (top ? 5 : 0); const R = () => (s = (s * 16807) % 2147483647) / 2147483647, base = top ? b.top : b.side;
  const rect = (col, a, X, Y, w, h, r = 4) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.roundRect(x + X, y + Y, w, h, r); c.fill(); c.globalAlpha = 1; };
  c.save(); c.beginPath(); c.rect(x, y, TILE, TILE); c.clip(); c.fillStyle = base; c.fillRect(x, y, TILE, TILE);
  const dots = (n, a, k) => { for (let i = 0; i < n; i++) { const w = 5 + R() * 8; rect(R() > .5 ? '#fff' : '#000', a, R() * 56, R() * 56, w, w * (k || .8), 3); } };
  const p = b.pat;
  if (p === 'dots') dots(9, .09);
  if (p === 'grass') { dots(top ? 9 : 7, .09); if (!top) { rect(b.top, 1, -4, -8, 72, 26, 0); for (let i = 0; i < 4; i++) rect(b.top, 1, i * 16 + 1, 8, 13, 14 + (i % 2) * 7, 6); } }
  if (p === 'stone') { rect('#000', .1, 0, 30, 64, 3, 0); rect('#000', .1, 22, 0, 3, 30, 0); rect('#000', .1, 42, 32, 3, 32, 0); rect('#fff', .14, 5, 5, 13, 5); rect('#fff', .14, 29, 6, 22, 5); rect('#fff', .14, 6, 38, 24, 5); }
  if (p === 'log') { if (top) { c.strokeStyle = '#8d5a34'; c.lineWidth = 4; c.globalAlpha = .6; for (const r of [8, 18, 28]) { c.beginPath(); c.arc(x + 32, y + 32, r, 0, 7); c.stroke(); } c.globalAlpha = 1; } else for (let i = 0; i < 4; i++) rect('#000', .14, 6 + i * 16, (i % 2) * 12 - 6, 5, 54); }
  if (p === 'plank') for (let i = 0; i < 4; i++) { rect('#7a4a1c', .35, 0, i * 16 + 14, 64, 2.5, 0); rect('#7a4a1c', .35, (i % 2) * 28 + 14, i * 16, 2.5, 15, 0); rect('#fff', .13, 0, i * 16 + 1, 64, 4, 0); }
  if (p === 'leaf') for (let i = 0; i < 15; i++) rect(R() > .5 ? '#8be070' : '#1f7a3a', .33, R() * 54, R() * 54, 12, 8, 5);
  if (p === 'brick') for (let i = 0; i < 4; i++) { rect('#ffe6d6', .75, 0, i * 16 + 13, 64, 3, 0); for (let j = 0; j < 2; j++) rect('#ffe6d6', .75, j * 32 + (i % 2) * 16 + 7, i * 16, 3, 14, 0); }
  if (p === 'shine') { c.strokeStyle = '#fff'; c.lineWidth = 6; c.globalAlpha = .8; c.beginPath(); c.moveTo(x + 14, y + 34); c.lineTo(x + 34, y + 14); c.moveTo(x + 16, y + 50); c.lineTo(x + 50, y + 16); c.stroke(); c.globalAlpha = 1; }
  if (p === 'wave') for (let i = 0; i < 4; i++) rect('#fff', .3, (i * 23) % 40, 8 + i * 14, 20, 4);
  if (p === 'lava') { for (let i = 0; i < 8; i++) { const w = 10 + R() * 14; rect(i % 2 ? '#ffd23e' : '#ff9a2a', .85, R() * 48, R() * 48, w, w * .7, 8); } }
  if (p === 'lamp') { rect('#fff', .8, 12, 12, 40, 40, 14); rect('#e0a92c', .8, 0, 0, 64, 5, 0); rect('#e0a92c', .8, 0, 59, 64, 5, 0); }
  if (p !== 'wave' && p !== 'lava') { rect('#fff', .26, 0, 0, 64, 4, 0); rect('#fff', .16, 0, 0, 4, 64, 0); rect('#000', .13, 0, 60, 64, 4, 0); rect('#000', .09, 60, 0, 4, 64, 0); }
  c.restore();
}
let atlasTex;
function atlas() {
  if (atlasTex) return atlasTex; const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  BLOCKS.forEach(b => { if (b) for (const s of [0, 1]) { const i = (b.id - 1) * 2 + s; drawTile(c, (i % 8) * TILE, Math.floor(i / 8) * TILE, b, !s); } });
  atlasTex = new THREE.CanvasTexture(cv); atlasTex.generateMipmaps = false; atlasTex.minFilter = THREE.LinearFilter; atlasTex.anisotropy = 4; return atlasTex;
}
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
let blockMats;
function getBlockMats() {
  return blockMats || (blockMats = { solid: new THREE.MeshLambertMaterial({ map: atlas(), vertexColors: true }), clear: new THREE.MeshLambertMaterial({ map: atlas(), vertexColors: true, transparent: true, opacity: .7, depthWrite: false }), glow: new THREE.MeshBasicMaterial({ map: atlas(), vertexColors: true }) });
}
// get(x,y,z) отдаёт номер кубика; строятся только видимые грани, углы слегка затеняются.
function meshBlocks(cells, get) {
  const parts = { solid: null, clear: null, glow: null }; for (const k in parts) parts[k] = { p: [], n: [], u: [], c: [], i: [] };
  const opaque = b => b && !isClear(b) && b !== 13, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const [x, y, z, b] of cells) {
    const B = BLOCKS[b], o = parts[B.glow ? 'glow' : isClear(b) ? 'clear' : 'solid'], low = isLiquid(b) && get(x, y + 1, z) !== b ? .14 : 0;
    FACES.forEach((F, f) => {
      const [nx, ny, nz] = F.n, nb = get(x + nx, y + ny, z + nz); if (opaque(nb) && !(low && f === 2) || nb === b && (isClear(b) || b === 13)) return;
      const t = (b - 1) * 2 + (f === 2 || f === 3 && B.pat !== 'grass' ? 0 : 1), tx = t % 8, ty = Math.floor(t / 8), s = o.p.length / 3, ao = [];
      F.c.forEach((c, k) => {
        o.p.push(x + c[0], y + c[1] - (c[1] ? low : 0), z + c[2]); o.n.push(nx, ny, nz); o.u.push((tx + .02 + UV[k][0] * .96) / 8, 1 - (ty + .98 - UV[k][1] * .96) / 8);
        let a = 1; if (!B.glow) { const d = c.map(q => q * 2 - 1), px = x + nx, py = y + ny, pz = z + nz, A = nx ? [0, d[1], 0] : [d[0], 0, 0], C = nz ? [0, d[1], 0] : [0, 0, d[2]]; const q = v => opaque(get(px + v[0], py + v[1], pz + v[2])) ? 1 : 0, s1 = q(A), s2 = q(C); a = 1 - .13 * (s1 + s2 + (s1 && s2 ? 1 : q([A[0] + C[0], A[1] + C[1], A[2] + C[2]]))); }
        ao.push(a); o.c.push(a, a, a);
      });
      ao[0] + ao[2] > ao[1] + ao[3] ? o.i.push(s, s + 1, s + 2, s, s + 2, s + 3) : o.i.push(s + 1, s + 2, s + 3, s + 1, s + 3, s);
    });
  }
  const g = new THREE.Group(), M = getBlockMats();
  for (const k in parts) { const o = parts[k]; if (!o.i.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); q.setIndex(o.i); const m = new THREE.Mesh(q, M[k]); m.castShadow = k === 'solid'; m.receiveShadow = k !== 'glow'; g.add(m); }
  return g;
}
function meshCells(cells) { const m = new Map(cells.map(c => [c[0] + ',' + c[1] + ',' + c[2], c[3]])); return meshBlocks(cells.filter(c => c[3]), (x, y, z) => m.get(x + ',' + y + ',' + z) || 0); }

// ---- Значки: фотографируем модели ----
const Icons = {};
function makeIcons() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.setSize(144, 144, false);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#fff', '#c9d3ee', .8)); const l = new THREE.DirectionalLight('#fff4dd', .5); l.position.set(2, 5, 4); sc.add(l);
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 200), box = new THREE.Box3(), sp = new THREE.Sphere();
  const shot = (key, o, dir, zoom = 1) => { sc.add(o); o.updateMatrixWorld(true); box.setFromObject(o); box.getBoundingSphere(sp); cam.position.copy(sp.center).addScaledVector(new THREE.Vector3(...dir).normalize(), sp.radius / Math.sin(.21) * .86 / zoom); cam.lookAt(sp.center); r.render(sc, cam); Icons[key] = r.domElement.toDataURL(); sc.remove(o); };
  BLOCKS.forEach(b => b && shot('b:' + b.id, meshCells([[0, 0, 0, b.id]]), [1, .85, 1.2]));
  for (const k in STAMPS) shot('s:' + k, meshCells(STAMPS[k].cells), [.8, .75, 1.3]);
  for (const k in THINGS) shot('e:' + k, makeThing(k), k === 'start' || k === 'spikes' ? [.5, 1, 1] : [.45, .35, 1.2], 1.08);
  for (const k in HEROES) shot('h:' + k, makeHero({ kind: k, color: HEROES[k].c, wear: 'none' }), [.35, .12, 1], 1.05);
  for (const k in WEARS) shot('w:' + k, makeHero({ kind: 'bear', color: '#c9b8a4', wear: k }), k === 'bag' || k === 'cape' ? [-.9, .3, -1] : [.35, .2, 1], 1.05);
  for (const k in SHOTS) { const g = new THREE.Group(); if (k !== 'none') makeBlaster(g, k); else g.add(makeHero({ kind: 'bear', color: '#c9b8a4' }).arms[0]); shot('t:' + k, g, [1, .45, .5], 1.05); }
  for (const k in RIDES) shot('r:' + k, makeHero({ kind: 'bear', color: '#c9b8a4', wear: 'none', ride: k }), k === 'jet' ? [-.9, .3, -1] : [.7, .35, 1], 1.05);
  const bolt = makeHero({ kind: 'robot', color: '#46c7c7', wear: 'none' }); bolt.arms[0].rotation.x = -2.5; shot('bolt', bolt, [.25, .05, 1], 1.1); shot('boltface', makeHero({ kind: 'robot', color: '#46c7c7', wear: 'none' }).head, [.2, .05, 1], 1.15);
  r.dispose(); if (r.forceContextLoss) r.forceContextLoss();
}
