// Сцена: свет, небо, море, мир из кубиков, предметы, частицы, камера.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const goalTurned = e => Math.abs(e.x - 11.5) > Math.abs(e.z - 11.5);
const Stage = {
  cam: { x: 12, y: 2, z: 12, yaw: .6, pitch: .7, dist: 30 }, spinning: false, t: 0, game: null, entMesh: new Map(), slow: 0, ratio: 2,
  init(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; this.ratio = Math.min(devicePixelRatio || 1, 2);
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#fff', 45, 130); this.camera = new THREE.PerspectiveCamera(45, 1, .1, 400); s.add(this.camera); this.gun = new THREE.Group(); this.camera.add(this.gun);
    this.mark = new THREE.Mesh(new THREE.ConeGeometry(.22, .42, 4), new THREE.MeshBasicMaterial({ color: '#ffe23e' })); this.mark.rotation.x = Math.PI; this.mark.visible = false; s.add(this.mark);
    this.hemi = new THREE.HemisphereLight('#fff', '#cde', .75); this.sun = new THREE.DirectionalLight('#fff', .5); this.sun.position.set(26, 34, 18); this.sun.target.position.set(12, 0, 12);
    Object.assign(this.sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 5, far: 90 }); this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0012; this.sun.shadow.normalBias = .03; this.sun.castShadow = true;
    s.add(this.hemi, this.sun, this.sun.target);
    this.skyC = document.createElement('canvas'); this.skyC.width = 4; this.skyC.height = 256; this.skyT = new THREE.CanvasTexture(this.skyC);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 20, 16), new THREE.MeshBasicMaterial({ map: this.skyT, side: THREE.BackSide, fog: false, depthWrite: false })); s.add(this.sky);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(9, 36), new THREE.MeshBasicMaterial({ color: '#fff7d0', fog: false })); s.add(this.disc);
    const sp = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, h = .1 + Math.random() * .85, q = Math.sqrt(1 - h * h); sp.push(Math.cos(a) * q * 170, h * 170, Math.sin(a) * q * 170); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 3, sizeAttenuation: false, fog: false })); s.add(this.stars);
    const wc = document.createElement('canvas'); wc.width = wc.height = 128; const c = wc.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#e4eef4'; for (const [x, y, w] of [[8, 20, 34], [70, 44, 44], [24, 78, 40], [84, 104, 30], [52, 8, 22]]) { c.beginPath(); c.roundRect(x, y, w, 7, 4); c.fill(); }
    this.seaT = new THREE.CanvasTexture(wc); this.seaT.wrapS = this.seaT.wrapT = THREE.RepeatWrapping; this.seaT.repeat.set(42, 42);
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ map: this.seaT })); this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(12, .52, 12); this.sea.receiveShadow = true; s.add(this.sea);
    this.clouds = new THREE.Group(); const cm = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#8899aa', fog: false, transparent: true, opacity: .92 });
    for (let i = 0; i < 9; i++) { const q = new THREE.Group(), n = 3 + i % 3; for (let j = 0; j < n; j++) { const m = new THREE.Mesh(roundBox(5, 2.6, 3.6, 1.2), cm); m.position.set(j * 3.2 - n * 1.6, (j % 2) * 1.1, (j % 3) * .9); q.add(m); } const a = i / 9 * 6.28; q.position.set(12 + Math.cos(a) * (46 + i % 3 * 12), 15 + (i * 7) % 11, 12 + Math.sin(a) * (46 + i % 3 * 12)); q.rotation.y = -a + 1.57; this.clouds.add(q); } s.add(this.clouds);
    const e = .02, lp = [V3(-e, .6, -e), V3(W + e, .6, -e), V3(W + e, .6, D + e), V3(-e, .6, D + e)]; this.border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineDashedMaterial({ color: '#fff', dashSize: .5, gapSize: .35 })); this.border.computeLineDistances(); s.add(this.border);
    this.world = new THREE.Group(); s.add(this.world);
    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.04, 1.04), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .35, depthWrite: false })); this.ghost.visible = false; s.add(this.ghost);
    this.bits = []; this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 260); this.im.frustumCulled = false; this.im.setColorAt(0, new THREE.Color()); this.im.count = 0; s.add(this.im);
    const wp = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) { wp[i * 3] = Math.random() * 34 - 5; wp[i * 3 + 1] = Math.random() * 22; wp[i * 3 + 2] = Math.random() * 34 - 5; }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); this.wx = new THREE.Points(wg, new THREE.PointsMaterial({ size: .16, color: '#fff', transparent: true, opacity: .85 })); this.wx.frustumCulled = false; s.add(this.wx);
    addEventListener('resize', () => this.resize()); this.resize();
  },
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w < h ? 58 : 45; this.camera.updateProjectionMatrix(); },
  get(x, y, z) { return inWorld(x, y, z) ? this.game.blocks[cellIndex(x, y, z)] : 0; },
  load(game) { this.game = game; this.rebuild(); this.syncEnts(true); this.setMood(game.mood, game.weather); this.showHero(null); },
  rebuild() {
    if (this.blocks) { this.world.remove(this.blocks); this.blocks.children.forEach(m => m.geometry.dispose()); }
    const cells = []; let i = 0; for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++, i++) if (this.game.blocks[i]) cells.push([x, y, z, this.game.blocks[i]]);
    this.world.add(this.blocks = meshBlocks(cells, (x, y, z) => this.get(x, y, z)));
  },
  syncEnts(all) {
    const keep = new Set(this.game.ents);
    for (const [e, m] of this.entMesh) if (all || !keep.has(e)) { this.world.remove(m); this.entMesh.delete(e); }
    for (const e of this.game.ents) if (!this.entMesh.has(e)) {
      const m = makeThing(e.t); m.position.set(e.x + .5, e.y, e.z + .5);
      if (e.t === 'door' || e.t === 'portal') { const s = (x, z) => this.get(x, e.y, z) ? 1 : 0; if (s(e.x, e.z - 1) + s(e.x, e.z + 1) > s(e.x - 1, e.z) + s(e.x + 1, e.z)) m.rotation.y = Math.PI / 2; }
      if (e.t === 'goal' && goalTurned(e)) m.rotation.y = e.x > 12 ? -Math.PI / 2 : Math.PI / 2; else if (e.t === 'goal' && e.z > 12) m.rotation.y = Math.PI;
      if (e.t === 'gate') { const L = this.game.ents.filter(q => q.t === 'gate'), i = L.indexOf(e), p = L[i - 1] || this.game.ents.find(q => q.t === 'start'), n = L[i + 1] || p; if (p && Math.abs(n.x - p.x) > Math.abs(n.z - p.z)) m.rotation.y = Math.PI / 2; }
      this.world.add(m); this.entMesh.set(e, m);
    }
  },
  setMood(k, weather) {
    const m = MOODS[k], c = this.skyC.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(.1, m.top); g.addColorStop(.52, m.bot); c.fillStyle = g; c.fillRect(0, 0, 4, 256); this.skyT.needsUpdate = true;
    this.scene.fog.color.set(m.bot); this.hemi.intensity = m.hemi; this.hemi.groundColor.set(m.ground); this.hemi.color.set(k === 'night' ? '#aebcf5' : '#fff'); this.sun.intensity = m.sun; this.sun.color.set(m.sunC); this.sea.material.color.set(m.sea);
    this.stars.visible = k === 'night'; this.disc.material.color.set(k === 'night' ? '#f3f0ff' : k === 'sunset' ? '#ffe0a0' : '#fffbe0'); this.clouds.visible = k !== 'night';
    if (weather) { this.weather = weather; this.wx.visible = weather !== 'none'; this.wx.material.color.set(weather === 'rain' ? '#bfe4ff' : '#fff'); this.wx.material.size = weather === 'rain' ? .11 : .2; }
  },
  showHero(hero, at) { if (this.hero) { this.world.remove(this.hero); this.hero = null; } if (hero) { this.hero = makeHero(hero); this.world.add(this.hero); if (at) this.hero.position.set(...at); } },
  // Метатель перед глазами, когда камера «глазами героя»
  holdGun(k) { this.gun.clear(); if (!k || k === 'none') return; makeBlaster(this.gun, k); this.gun.position.set(.2, -.36, -1); this.gun.rotation.y = Math.PI; this.gun.scale.setScalar(.6); this.gun.traverse(o => { o.castShadow = false; }); },
  // Герой стоит на «Старте», пока игра в редакторе
  standHero() { const s = this.game.ents.find(e => e.t === 'start'); this.showHero(s ? this.game.hero : null, s && [s.x + .5, s.y + .1, s.z + .5]); if (this.hero) this.hero.rotation.y = this.cam.yaw; },
  burst(x, y, z, colors, n = 12, pow = 3) { for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x, y, z, vx: (Math.random() - .5) * pow, vy: Math.random() * pow * 1.2 + 1, vz: (Math.random() - .5) * pow, s: .07 + Math.random() * .1, l: .5 + Math.random() * .7, c: new THREE.Color(pick(colors)) }); },
  fireworks(p) { const cols = ['#ff5b5b', '#ffd23e', '#4a8bff', '#ff8fc7', '#58c464', '#fff']; for (let i = 0; i < 5; i++) setTimeout(() => this.burst(p.x + Math.random() * 6 - 3, p.y + 3 + Math.random() * 2, p.z + Math.random() * 6 - 3, cols, 42, 9), i * 260); Sound.sfx('fire'); },
  ray(px, py) { const v = new THREE.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(this.camera).sub(this.camera.position).normalize(); return this.cast(this.camera.position, v, 200); },
  // Луч идёт по клеткам и находит первую занятую. prev — пустая клетка перед ней.
  cast(o, d, max, solidOnly) {
    const lo = [0, -1, 0], hi = [W, H + 3, D], O = [o.x, o.y, o.z], V = [d.x, d.y, d.z]; let t0 = 0, t1 = max, ax = 1;
    for (let k = 0; k < 3; k++) { if (Math.abs(V[k]) < 1e-9) { if (O[k] < lo[k] || O[k] > hi[k]) return null; continue; } let a = (lo[k] - O[k]) / V[k], b = (hi[k] - O[k]) / V[k]; if (a > b) [a, b] = [b, a]; if (a > t0) { t0 = a; ax = k; } t1 = Math.min(t1, b); } if (t0 > t1) return null;
    const c = O.map((v, k) => Math.max(lo[k], Math.min(hi[k] - 1, Math.floor(v + V[k] * (t0 + 1e-5))))), st = V.map(v => Math.sign(v)), dt = V.map(v => Math.abs(1 / v)), nx = V.map((v, k) => v ? ((c[k] + (v > 0 ? 1 : 0)) - O[k]) / v : Infinity);
    let t = t0; const at = {}; if (!solidOnly) this.game.ents.forEach(e => { at[[e.x, e.y, e.z]] = e; if (e.t === 'door' || e.t === 'flag' || e.t === 'portal') at[[e.x, e.y + 1, e.z]] = at[[e.x, e.y + 1, e.z]] || e; });
    for (let i = 0; i < 120 && t <= t1; i++) {
      const b = this.get(...c), e = at[c];
      if (b && !(solidOnly && isLiquid(b)) || e || c[1] < 0 && !solidOnly) { const n = [0, 0, 0]; n[ax] = -st[ax]; const prev = c.map((v, k) => v + n[k]); return { cell: e ? [e.x, e.y, e.z] : c.slice(), prev, n, ent: e, block: b, t }; }
      ax = nx[0] < nx[1] ? (nx[0] < nx[2] ? 0 : 2) : (nx[1] < nx[2] ? 1 : 2); t = nx[ax]; nx[ax] += dt[ax]; c[ax] += st[ax]; if (c[ax] < lo[ax] || c[ax] >= hi[ax]) return null;
    } return null;
  },
  project(x, y, z) { const v = V3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 }; },
  topHit(x, z) { let y = H - 1; while (y >= 0 && !this.get(x, y, z)) y--; return { cell: [x, y, z], prev: [x, y + 1, z], n: [0, 1, 0], ent: this.game.ents.find(e => e.x === x && e.z === z && e.y === y + 1), block: this.get(x, y, z) }; },
  placeCam() { const c = this.cam, q = Math.cos(c.pitch) * c.dist; this.camera.position.set(c.x + Math.sin(c.yaw) * q, c.y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * q); if (this.camera.position.y < 1) this.camera.position.y = 1; this.camera.lookAt(c.x, c.y, c.z); this.camera.updateMatrixWorld(); },
  frame() { const p = innerWidth < innerHeight; Object.assign(this.cam, { x: 12, y: 1, z: 12.5, yaw: .55, pitch: .72, dist: p ? 42 : 34 }); },
  update(dt) {
    this.t += dt; const t = this.t; if (this.spinning) this.cam.yaw += dt * .12; this.placeCam();
    for (const [e, m] of this.entMesh) { if (m.spin) { m.spin.rotation.y = t * 2.2 + e.x; m.spin.position.y = (m.spinY || .5) + Math.sin(t * 2.5 + e.x + e.z) * .07; } if (m.wave) m.wave.rotation.y = Math.sin(t * 2.4) * .16; if (m.pulse) m.pulse.scale.x = 1 + Math.sin(t * 4) * .06; if (THINGS[e.t].friend) { m.position.y = (e.py ?? e.y) + Math.abs(Math.sin(t * 3 + e.x)) * .08; } if (m.squash && !e.live) m.squash.scale.y = 1 + Math.sin(t * 5 + e.x) * .05; }
    if (this.hero && !Play.active) animHero(this.hero, t, 0, false);
    this.seaT.offset.set(t * .012, t * .02); this.clouds.rotation.y = 0; this.clouds.children.forEach((c, i) => { c.position.y += Math.sin(t * .4 + i) * .002; });
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position); this.disc.position.copy(this.camera.position).add(V3(-95, 62, -110)); this.disc.lookAt(this.camera.position);
    if (this.wx.visible) { const p = this.wx.geometry.attributes.position, a = p.array, v = this.weather === 'rain' ? 17 : 1.6; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= v * dt; if (this.weather === 'snow') a[i] += Math.sin(t + i) * dt * .4; if (a[i + 1] < .5) a[i + 1] = 22; } p.needsUpdate = true; }
    const M = this._m || (this._m = new THREE.Matrix4()); this.bits = this.bits.filter(b => (b.l -= dt) > 0); this.im.count = this.bits.length;
    this.bits.forEach((b, i) => { b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = b.s * Math.min(1, b.l * 3); M.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.im.setMatrixAt(i, M); this.im.setColorAt(i, b.c); }); if (this.bits.length) { this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true; }
  },
  // Если планшет не успевает рисовать, снижаем чёткость
  pace(dt) { this.slow = dt > .03 ? this.slow + 1 : Math.max(0, this.slow - 2); if (this.slow > 60 && this.ratio > .8) { this.ratio = Math.max(.75, this.ratio * .75); this.slow = 0; if (this.ratio < 1) { this.r.shadowMap.enabled = false; this.sun.castShadow = false; for (const k in blockMats) blockMats[k].needsUpdate = true; for (const k in matCache) matCache[k].needsUpdate = true; this.sea.material.needsUpdate = true; } this.resize(); } },
  render() { this.r.render(this.scene, this.camera); },
  // Картинка игры для списка «Мои игры»
  photo(game) {
    const old = this.game, cam = { ...this.cam }, sp = this.border.visible; this.load(game); this.standHero(); this.border.visible = false; Object.assign(this.cam, { x: 12, y: 1.5, z: 12, yaw: .55, pitch: .6, dist: 33 }); this.camera.aspect = 1.6; this.camera.fov = 45; this.camera.updateProjectionMatrix(); this.placeCam(); this.sky.position.copy(this.camera.position); this.render();
    const c = document.createElement('canvas'); c.width = 400; c.height = 250; c.getContext('2d').drawImage(this.canvas, 0, 0, 400, 250); const url = c.toDataURL('image/jpeg', .82);
    Object.assign(this.cam, cam); this.border.visible = sp; this.resize(); if (old) this.load(old); return url;
  },
};
