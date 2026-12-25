// Игра: движение героя, столкновения, монстры и выполнение правил, которые собрал ребёнок.
const GRAV = 26, BODY = .3, TALL = 1.35;
const Play = {
  active: false, input: { x: 0, y: 0, jump: false }, keys: {},
  start(game, opts = {}) {
    this.src = game; const g = this.g = unpackGame(JSON.parse(JSON.stringify(packGame(game)))); this.opts = opts; g.ents.forEach(e => { e.live = true; e.px = e.x + .5; e.py = e.y; e.pz = e.z + .5; e.dir = 0; e.hp = e.t === 'crystal' ? 5 : THINGS[e.t].hp; e.wait = 1.5 + Math.random() * 2; });
    this.home = g.ents.find(e => e.t === 'start') || { x: 12, y: Stage.topHit.call({ ...Stage, game: g, get: Stage.get }, 12, 12).prev[1], z: 12 };
    Object.assign(this, { active: true, over: false, won: false, t: 0, hearts: g.hearts, coins: 0, total: g.ents.filter(e => e.t === 'coin').length, left: g.time || 0, keysHeld: 0, inv: 0, cool: {}, fx: {}, ents: g.ents.slice(), auto: null, points: 0, passed: 0, gates: g.ents.filter(e => e.t === 'gate'), foes: g.ents.filter(e => THINGS[e.t].hp).length, shots: this.clearShots(), nextShot: 0, aimAt: null, paintAt: 0, dirty: false, tool: 'pick', near: new Set(), safe: 0 });
    this.view = g.hero.view; this.input = { x: 0, y: 0, jump: false, fire: false }; Stage.load(g); Stage.holdGun(this.view === 'eyes' ? g.hero.shot : null); Stage.spinning = false; Stage.border.visible = false; Stage.showHero(g.hero); this.pos = V3(0, 0, 0); this.vel = V3(0, 0, 0); this.face = Math.PI; this.toHome();
    Object.assign(Stage.cam, this.view === 'top' ? { yaw: 0, pitch: 1.12, dist: 15 } : { yaw: 0, pitch: this.view === 'eyes' ? .02 : .5, dist: this.view === 'eyes' ? .05 : 9 }); this.follow(1); Sound.play(g.music); Stats.hit('play'); UI.hud(true); this.fire('start');
  },
  clearShots() { (this.shots || []).forEach(s => Stage.scene.remove(s.m)); return []; },
  stop() { this.active = false; this.shots = this.clearShots(); Stage.holdGun(null); Stage.mark.visible = false; UI.bubble(null); },
  toHome() { this.pos.set(this.home.x + .5, this.home.y + .12, this.home.z + .5); this.vel.set(0, 0, 0); this.ground = false; },
  solid(x, y, z) { const b = Stage.get(x, y, z); if (b && !isLiquid(b)) return true; const d = this.ents.find(e => e.t === 'door' && !e.open && e.x === x && e.z === z && (e.y === y || e.y + 1 === y)); if (d) { this.touchDoor = d; return true; } return false; },
  hit(x, y, z) { for (let i = Math.floor(x - BODY); i <= Math.floor(x + BODY); i++) for (let k = Math.floor(z - BODY); k <= Math.floor(z + BODY); k++) for (let j = Math.floor(y + .002); j <= Math.floor(y + TALL); j++) if (this.solid(i, j, k)) return true; return false; },
  fire(w, cd = .9) {
    if (this.over || (this.cool[w] || 0) > this.t) return; this.cool[w] = this.t + cd; let done = false;
    for (const [a, b] of this.g.rules) if (a === w) { done = true; Stats.hit('fired'); this.act(b, w); if (this.over) break; } return done;
  },
  act(b, why) {
    const p = this.pos;
    if (b === 'win') return this.end(true); if (b === 'lose') return this.end(false, why);
    if (b === 'hurt') { if (this.inv > this.t) return; this.inv = this.t + 1.6; this.hearts--; Sound.sfx('hurt'); Stage.burst(p.x, p.y + .8, p.z, ['#ff5b5b', '#fff'], 14, 4); if (this.hearts <= 0) return this.end(false, why); }
    if (b === 'point') { this.points++; Sound.sfx('coin'); if (this.points >= this.g.need) this.fire('points', 1e9); }
    if (b === 'heal') { this.hearts = Math.min(5, this.hearts + 1); Sound.sfx('heal'); }
    if (b === 'home') { this.toHome(); Sound.sfx('portal'); }
    if (b === 'fireworks') Stage.fireworks(p);
    if (b === 'superjump') { this.fx.jump = this.t + 8; Sound.sfx('spring'); } if (b === 'fast') { this.fx.fast = this.t + 8; Sound.sfx('spring'); }
    if (b === 'giant') this.fx.giant = this.t + 8;
    if (b === 'openDoors') this.ents.forEach(e => e.t === 'door' && this.open(e));
    if (b === 'noMonsters') this.ents.filter(e => ['walker', 'chaser', 'bot', 'boss', 'nest'].includes(e.t)).forEach(e => { Stage.burst(e.px, e.py + .5, e.pz, ['#c9a6ff', '#fff'], 16); this.gone(e); });
    if (b === 'night') { this.g.mood = 'night'; Stage.setMood('night'); }
    UI.hud();
  },
  open(d) { if (!d.open) { d.open = true; Sound.sfx('door'); } },
  gone(e) { this.ents = this.ents.filter(q => q !== e); this.g.ents = this.ents; Stage.syncEnts(); },
  end(win, why) {
    if (this.over) return; this.over = true; this.won = win; Sound.play('none'); Sound.sfx(win ? 'win' : 'lose'); this.input = { x: 0, y: 0, jump: false, fire: false }; UI.bubble(null);
    if (win) { Stats.hit('win'); Stage.fireworks(this.pos); } setTimeout(() => this.active && this.over && UI.endCard(win, why), win ? 1300 : 700);
  },
  follow(k) {
    const c = Stage.cam, p = this.pos; if (this.view === 'eyes') { c.x = p.x; c.y = p.y + 1.15; c.z = p.z; c.dist = .05; return; } const far = this.view === 'top' ? 15 : 9; c.x += (p.x - c.x) * k; c.y += (p.y + 1.1 - c.y) * k; c.z += (p.z - c.z) * k; let d = far;
    const dir = V3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), h = this.view === 'back' && Stage.cast(V3(p.x, p.y + 1.1, p.z), dir, 9, true); if (h) d = Math.max(2.2, h.t - .3); c.dist += (d - c.dist) * (d < c.dist ? Math.min(1, k * 2.5) : k * .4);
  },
  update(dt) {
    if (!this.active) return; const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) this.step(dt / n);
    this.follow(1 - Math.exp(-dt * 9)); const h = Stage.hero, sp = Math.hypot(this.vel.x, this.vel.z); h.position.copy(this.pos); let df = this.face - h.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); h.rotation.y += df * Math.min(1, dt * 14);
    const big = this.fx.giant > this.t ? 1.7 : 1; h.scale.lerp(V3(big, big, big), Math.min(1, dt * 6)); h.visible = !(this.inv > this.t && Math.floor(this.t * 12) % 2) && Stage.cam.dist > 1.5; if (Stage.gun.children.length) Stage.gun.position.z = -1 + Math.max(0, this.nextShot - this.t) * .35; this.showMark();
    if (this.dirty && this.paintAt < this.t) { this.dirty = false; this.paintAt = this.t + .15; Stage.rebuild(); }
    if (this.over && this.won) { h.rotation.y += dt * 5; h.position.y += Math.abs(Math.sin(this.t * 7)) * .5; animHero(h, this.t, 0, true); } else animHero(h, this.t, sp, !this.ground);
    if (this.g.time && !this.over) { const a = Math.ceil(this.left); this.left = Math.max(0, this.left - dt); if (Math.ceil(this.left) !== a) UI.hud(); if (!this.left) this.fire('timeUp', 1e9); }
    UI.trackBubble();
  },
  step(dt) {
    this.t += dt; const p = this.pos, v = this.vel, K = this.keys, inp = this.input; let ix = inp.x + (K.right ? 1 : 0) - (K.left ? 1 : 0), iy = inp.y + (K.down ? 1 : 0) - (K.up ? 1 : 0), jump = inp.jump || K.jump;
    if (this.auto) { const s = this.auto[0]; if (!s) this.auto = null; else { ix = s[1]; iy = s[2]; jump = !!s[3]; inp.fire = !!s[4]; if ((s[0] -= dt) <= 0) this.auto.shift(); } }
    const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; } if (this.over) ix = iy = jump = 0; if (this.view === 'eyes') { Stage.cam.yaw -= ix * dt * 2; ix *= .25; } if (!this.over && (inp.fire || K.fire)) this.shoot(); this.fly(dt);
    const yaw = Stage.cam.yaw, dx = Math.cos(yaw) * ix + Math.sin(yaw) * iy, dz = -Math.sin(yaw) * ix + Math.cos(yaw) * iy;
    const cx = Math.floor(p.x), cz = Math.floor(p.z), feet = Stage.get(cx, Math.floor(p.y + .15), cz), body = Stage.get(cx, Math.floor(p.y + .5), cz), under = Stage.get(cx, Math.floor(p.y - .1), cz), wet = feet === 12 || body === 12;
    const spd = SPEEDS[this.g.hero.speed].v * (this.fx.fast > this.t ? 1.6 : 1) * (wet ? .6 : 1) * (this.g.hero.ride === 'car' ? 1.7 : 1), grip = this.ground ? (under === 10 ? 2 : this.g.hero.ride === 'car' ? 5 : 14) : 6, q = Math.min(1, grip * dt); v.x += (dx * spd - v.x) * q; v.z += (dz * spd - v.z) * q;
    if (Math.hypot(dx, dz) > .1) { this.face = Math.atan2(dx, dz); if (!this.dragging && this.view === 'back' && iy < .55) { let a = Math.atan2(-dx, -dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); Stage.cam.yaw += a * dt * (this.g.hero.ride === 'car' ? 1.7 : .75); } }
    if (this.ground) this.last = this.t;
    if (jump && !this.held && (this.t - (this.last ?? -9) < .12 || wet) && v.y < 3) { v.y = Math.sqrt(2 * GRAV * JUMPS[this.fx.jump > this.t ? 2 : this.g.hero.jump].v) * (wet ? .75 : 1); this.last = -9; Sound.sfx('jump'); Stats.hit('jump'); this.held = true; } if (!jump) this.held = false; if (jump && this.g.hero.ride === 'jet' && this.t - (this.last ?? -9) > .25 && p.y < H + 3) { v.y = Math.min(5.5, v.y + 55 * dt); if (Math.random() < .4) Stage.burst(p.x, p.y + .2, p.z, ['#ffb03e', '#ff5b2a'], 1, 1); }
    v.y = Math.max(-22, v.y - GRAV * dt * (wet ? .35 : 1)); if (wet) v.y = Math.max(v.y, -2.2); this.touchDoor = null;
    let bump = false; if (this.hit(p.x + v.x * dt, p.y, p.z)) { v.x = 0; bump = true; } else p.x += v.x * dt; if (this.hit(p.x, p.y, p.z + v.z * dt)) { v.z = 0; bump = true; } else p.z += v.z * dt;
    if (this.touchDoor && bump) { const d = this.touchDoor; if (this.keysHeld > 0) { this.keysHeld--; this.open(d); UI.hud(); } else if (!((this.cool.lock || 0) > this.t)) { this.cool.lock = this.t + 4; UI.bubble('Нужен ключ!', d); Sound.say('Нужен ключ!'); } }
    else if (bump && this.ground && Math.hypot(dx, dz) > .3 && !this.hit(p.x + dx * .4, p.y + 1.03, p.z + dz * .4) && !this.hit(p.x, p.y + 1.03, p.z)) v.y = Math.sqrt(2 * GRAV * 1.18);
    const was = v.y, ny = p.y + v.y * dt; this.ground = false; if (this.hit(p.x, ny, p.z)) { if (v.y < 0) { const fy = Math.floor(ny + .002) + 1; if (!this.hit(p.x, fy, p.z)) p.y = fy; this.ground = true; } v.y = 0; } else p.y = ny;
    if (feet === 13 || body === 13 || under === 13 && p.y - Math.floor(p.y) < .05) { this.fire('danger'); v.y = 10; }
    if (p.y < -.25) { Stage.burst(p.x, .7, p.z, ['#fff', '#aee4ff'], 22, 5); Sound.sfx('erase'); this.fire('sea', .3); if (!this.over) this.toHome(); }
    this.touch(was, dt);
  },
  touch(vy, dt) {
    const p = this.pos;
    for (const e of this.ents.slice()) {
      if (this.over) return; if (e.t === 'walker' || e.t === 'chaser' || e.t === 'boss') this.think(e, dt); if (e.t === 'bot' || e.t === 'boss') this.throwAt(e, dt); if (e.t === 'nest') this.spawn(e, dt); if (e.t === 'rival') this.race(e, dt); if (e.t === 'ball') { this.roll(e, dt); continue; } if (e.t === 'gate') { this.pass(e); continue; } if (this.over) return;
      const big = e.t === 'boss' ? 1.75 : 1, ax = Math.abs(e.px - p.x) / big, az = Math.abs(e.pz - p.z) / big, dy = (p.y - e.py) / big, reach = e.t === 'flag' ? 1.12 : .68, on = ax < reach && az < reach && dy > -1.3 && dy < .95, m = Stage.entMesh.get(e);
      if (e.t === 'door' && e.open && m) m.hinge.rotation.y += (-1.7 - m.hinge.rotation.y) * Math.min(1, dt * 7);
      if (THINGS[e.t].friend) { const d = Math.hypot(e.px - p.x, e.pz - p.z), near = d < 2.3 && Math.abs(dy) < 2; if (m && d < 6) m.rotation.y = Math.atan2(p.x - e.px, p.z - e.pz); if (near && !this.near.has(e)) { this.near.add(e); const s = e.say || 'Привет!'; UI.bubble(s, e); Sound.say(s, !PHRASES.includes(s)); this.fire('friend'); } if (!near && d > 3.2) this.near.delete(e); continue; }
      if (!on) { if (e.t === 'portal') e.used = false; continue; }
      if (e.t === 'coin') { this.coins++; this.gone(e); Sound.sfx('coin'); Stats.hit('coin'); Stage.burst(e.px, e.py + .5, e.pz, ['#ffd23e', '#fff3a8'], 10); this.fire('coin', 0); if (this.coins === this.total) this.fire('allCoins', 0); UI.hud(); }
      else if (e.t === 'heart') { this.hearts = Math.min(5, this.hearts + 1); this.gone(e); Sound.sfx('heal'); UI.hud(); }
      else if (e.t === 'key') { this.keysHeld++; this.gone(e); Sound.sfx('key'); this.fire('key', 0); UI.hud(); }
      else if (e.t === 'flag') this.fire('flag', 1.5);
      else if (e.t === 'spikes') { if (dy < .5) { this.fire('danger'); this.vel.y = Math.max(this.vel.y, 7); } }
      else if (e.t === 'spring') { if (vy <= 0 && dy < .6) { this.vel.y = Math.sqrt(2 * GRAV * 6.6); Sound.sfx('spring'); this.fire('spring'); } }
      else if (e.t === 'portal') { if (!e.used && ax < .5 && az < .5) { const all = this.ents.filter(q => q.t === 'portal'), o = all[(all.indexOf(e) + 1) % all.length]; if (o !== e) { o.used = true; p.set(o.px, o.py + .05, o.pz); this.vel.set(0, 0, 0); Sound.sfx('portal'); Stage.burst(p.x, p.y + .8, p.z, ['#8ff0ff', '#7c4dff'], 20, 4); } } }
      else if (e.t === 'walker' || e.t === 'chaser' || e.t === 'boss') { if (vy < -2 && dy > .3) { this.vel.y = 9; Sound.sfx('stomp'); Stats.hit('stomp'); this.fire('stomp', 0); this.damage(e, 2); } else if (ax < .6 && az < .6 && this.inv < this.t) { this.fire('monster'); this.vel.x = Math.sign(p.x - e.px) * 6; this.vel.z = Math.sign(p.z - e.pz) * 6; } }
    }
  },
  // ---- Метатель: сам наводится на ближайшую цель впереди ----
  sees(a, b) { const d = b.clone().sub(a), L = d.length(); const h = Stage.cast(a, d.normalize(), L, true); return !h || h.t > L - .7; },
  pickTarget() {
    if (this.g.hero.shot === 'none') return null; const o = V3(this.pos.x, this.pos.y + .8, this.pos.z), dir = this.view === 'top' ? this.face : Stage.cam.yaw + Math.PI; let best = null, score = 1e9;
    for (const e of this.ents) { if (!THINGS[e.t].hp) continue; const c = this.mid(e), dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d > 17) continue; let a = Math.atan2(dx, dz) - dir; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); const lim = this.view === 'eyes' ? .28 : this.view === 'top' ? .9 : .6; if (a > lim && d > 2) continue; const q = d + a * 9; if (q < score && this.sees(o, c)) { score = q; best = e; } } return best;
  },
  mid(e) { return V3(e.px, e.py + (e.t === 'target' ? .85 : e.t === 'boss' ? 1 : .55), e.pz); },
  showMark() {
    const k = Stage.mark, n = this.gates[this.passed]; if (this.g.hero.shot !== 'none' && !(this.t < this.seek)) { this.seek = this.t + .12; this.aimAt = this.over ? null : this.pickTarget(); } const e = this.aimAt && this.ents.includes(this.aimAt) ? this.aimAt : n; k.visible = !!e && !this.over; if (!e) return;
    k.position.set(e.px ?? e.x + .5, (e.py ?? e.y) + (e === n ? 3.4 : e.t === 'boss' ? 2.9 : 1.75) + Math.sin(this.t * 6) * .12, e.pz ?? e.z + .5); k.rotation.y = this.t * 3;
  },
  ballMesh(c) { const m = new THREE.Mesh(geoCache.shot || (geoCache.shot = new THREE.SphereGeometry(.16, 10, 8)), mat(c, { basic: 1 })); Stage.scene.add(m); return m; },
  shoot() {
    const k = this.g.hero.shot; if (k === 'none' || this.t < this.nextShot) return; this.nextShot = this.t + .28; const p = this.pos, o = V3(p.x, p.y + .85, p.z), aim = this.aimAt && this.ents.includes(this.aimAt) ? this.aimAt : null; let d;
    if (aim) { d = this.mid(aim).sub(o).normalize(); this.face = Math.atan2(d.x, d.z); } else if (this.view === 'top') d = V3(Math.sin(this.face), .04, Math.cos(this.face)); else { const c = Stage.cam; this.face = c.yaw + Math.PI; d = V3(-Math.sin(c.yaw), this.view === 'eyes' ? -Math.sin(c.pitch) : .04, -Math.cos(c.yaw)).normalize(); }
    const col = k === 'paint' ? pick([14, 15, 16, 17]) : 0; this.shots.push({ mine: true, k, col, p: o.addScaledVector(d, this.view === 'eyes' ? 1.3 : .5), v: d.multiplyScalar(20), l: 1.3, m: this.ballMesh(col ? BLOCKS[col].top : SHOTS[k].c) }); Sound.sfx('shoot'); Stats.hit('shoot');
  },
  throwAt(e, dt) { const m = Stage.entMesh.get(e), o = this.mid(e), t = V3(this.pos.x, this.pos.y + .7, this.pos.z), d = o.distanceTo(t); if (m && e.t === 'bot' && d < 14) m.rotation.y = Math.atan2(t.x - o.x, t.z - o.z); if (e.ice > this.t || (e.wait -= dt) > 0 || d > 12) return; e.wait = 2.4; if (!this.sees(o, t)) return; const v = t.sub(o).normalize(); this.shots.push({ p: o.addScaledVector(v, .7), v: v.multiplyScalar(6.5), l: 2.6, m: this.ballMesh('#ff8a2a') }); Sound.sfx('jump'); },
  // Полёт шариков
  fly(dt) {
    this.shots = this.shots.filter(s => {
      s.l -= dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); let dead = s.l <= 0; const c = [Math.floor(s.p.x), Math.floor(s.p.y), Math.floor(s.p.z)], b = Stage.get(...c);
      if (!dead && s.mine) for (const e of this.ents) { if (!THINGS[e.t].hp) continue; if (this.mid(e).distanceTo(s.p) < (e.t === 'boss' ? 1.25 : .72)) { dead = true; if (s.k === 'snow') e.ice = this.t + 2; if (s.k === 'water' && e.t !== 'target' && e.t !== 'nest' && e.t !== 'bot') this.shove(e, s.v.x * .05, s.v.z * .05); Stage.burst(s.p.x, s.p.y, s.p.z, [s.col ? BLOCKS[s.col].top : SHOTS[s.k].c], 8); Sound.sfx('splat'); this.damage(e, 1); break; } }
      if (!dead && !s.mine && Math.hypot(s.p.x - this.pos.x, s.p.z - this.pos.z) < .5 && s.p.y > this.pos.y - .1 && s.p.y < this.pos.y + 1.5) { dead = true; if (!this.over) this.fire('monster'); }
      if (!dead && b && !isLiquid(b)) { dead = true; Stage.burst(s.p.x, s.p.y, s.p.z, [s.col ? BLOCKS[s.col].top : s.mine ? SHOTS[s.k].c : '#ff8a2a'], 6); if (s.col && !isClear(b) && !BLOCKS[b].glow) { this.g.blocks[cellIndex(...c)] = s.col; this.dirty = true; } }
      if (!dead && b === 13 && s.k === 'water') { dead = true; this.g.blocks[cellIndex(...c)] = 4; this.dirty = true; Stage.burst(s.p.x, s.p.y + .4, s.p.z, ['#fff', '#cde'], 12); }
      if (dead) Stage.scene.remove(s.m); return !dead;
    });
  },
  shove(e, x, z) { const f = (a, b) => { const c = Math.floor(a), d = Math.floor(b), y = Math.round(e.py), s = Stage.get(c, y, d); return inWorld(c, 0, d) && (!s || isLiquid(s)) && Stage.get(c, y - 1, d); }; if (f(e.px + x, e.pz + z)) { e.px += x; e.pz += z; } },
  damage(e, n) {
    e.hp = (e.hp || 1) - n; const m = Stage.entMesh.get(e); if (e.hp > 0) { if (m) { m.scale.set(1.2, .8, 1.2); setTimeout(() => m.scale.set(1, 1, 1), 110); } return; }
    if (!this.ents.includes(e)) return; const c = this.mid(e); Stage.burst(c.x, c.y, c.z, ['#fff', '#ffd23e', '#ff8fc7', '#8ff0ff'], e.t === 'boss' ? 60 : 20, e.t === 'boss' ? 8 : 4); this.gone(e); Sound.sfx('stomp'); Stats.hit('ko'); this.fire('hit', 0); if (!this.over && !this.ents.some(q => THINGS[q.t].hp)) this.fire('allHits', 1e9); UI.hud();
  },
  // Гнездо выпускает монстров, пока их не станет шесть
  spawn(e, dt) { if ((e.wait -= dt) > 0 || e.ice > this.t) return; e.wait = 4.5; if (this.ents.filter(q => q.born).length >= 6) return; const a = V3(this.pos.x - e.px, 0, this.pos.z - e.pz).normalize(), q = { t: 'chaser', x: e.x, y: e.y, z: e.z, live: true, born: true, hp: 1, px: e.px + a.x * .3, py: e.y, pz: e.pz + a.z * .3, dir: 0, wait: 2 }; this.ents.push(q); this.g.ents = this.ents; Stage.syncEnts(); Stage.burst(e.px, e.py + 1, e.pz, ['#c9a6ff', '#fff'], 10); },
  // ---- Гонка ----
  pass(e) { const n = this.gates[this.passed], m = Stage.entMesh.get(e); if (m) m.scale.y = e === n ? 1 + Math.sin(this.t * 5) * .04 : 1; if (e !== n || Math.hypot(e.px - this.pos.x, e.pz - this.pos.z) > 1.9 || Math.abs(e.py - this.pos.y) > 3) return; this.passed++; Sound.sfx('gate'); Stats.hit('gate'); Stage.burst(e.px, e.py + 1.5, e.pz, ['#fff', '#ff5b2a', '#ffd23e'], 24, 5); if (this.passed === this.gates.length) this.fire('allGates', 1e9); UI.hud(); },
  race(e, dt) { const n = this.gates[e.lap || 0]; if (!n || this.t < 1) return; const dx = n.px - e.px, dz = n.pz - e.pz, d = Math.hypot(dx, dz), m = Stage.entMesh.get(e); if (d < .8) { e.lap = (e.lap || 0) + 1; if (e.lap === this.gates.length) this.fire('rival', 1e9); return; } const s = 3.6 * dt / d; e.px += dx * s; e.pz += dz * s; let y = Math.floor(e.py + 1.2); while (y > 0 && !Stage.get(Math.floor(e.px), y - 1, Math.floor(e.pz))) y--; e.py += (Math.max(y, .6) - e.py) * Math.min(1, dt * 9); if (m) { m.position.set(e.px, e.py, e.pz); let a = Math.atan2(dx, dz) - m.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.rotation.y += a * Math.min(1, dt * 6); } },
  // ---- Мяч ----
  roll(e, dt) {
    const v = e.v || (e.v = V3(0, 0, 0)), R = .38, m = Stage.entMesh.get(e), S = (x, y, z) => { const b = Stage.get(Math.floor(x), Math.floor(y), Math.floor(z)); return b && !isLiquid(b); }, kick = (x, y, z, pow, reach) => { const dx = e.px - x, dz = e.pz - z, d = Math.hypot(dx, dz) || .1; if (d > reach || Math.abs(e.py - y) > 1.2 || e.kick > this.t) return; e.kick = this.t + .18; v.set(dx / d * pow, 2.6, dz / d * pow); Sound.sfx('kick'); };
    kick(this.pos.x, this.pos.y, this.pos.z, Math.max(4.5, Math.hypot(this.vel.x, this.vel.z) * 1.55), .82); for (const q of this.ents) if (q.t === 'walker' || q.t === 'chaser') kick(q.px, q.py, q.pz, 6, .8);
    for (const s of this.shots) if (s.mine && s.p.distanceTo(V3(e.px, e.py + R, e.pz)) < .6) { v.x += s.v.x * .25; v.z += s.v.z * .25; s.l = 0; }
    v.y -= 18 * dt; const f = Math.exp(-dt * 1.1); v.x *= f; v.z *= f; const y = e.py + R;
    if (S(e.px + v.x * dt + Math.sign(v.x) * R, y, e.pz)) v.x *= -.7; else e.px += v.x * dt; if (S(e.px, y, e.pz + v.z * dt + Math.sign(v.z) * R)) v.z *= -.7; else e.pz += v.z * dt;
    if (v.y < 0 && S(e.px, e.py + v.y * dt, e.pz)) { e.py = Math.floor(e.py + v.y * dt) + 1; v.y = v.y < -2.5 ? v.y * -.55 : 0; } else e.py += v.y * dt;
    const home = () => { e.px = e.x + .5; e.py = e.y + 1; e.pz = e.z + .5; v.set(0, 0, 0); }; if (e.py < -.3) { Stage.burst(e.px, .7, e.pz, ['#fff', '#aee4ff'], 14, 4); home(); }
    for (const g of this.ents) if (g.t === 'goal') { const dx = Math.abs(e.px - g.px), dz = Math.abs(e.pz - g.pz), T = goalTurned(g); if ((T ? dz : dx) < 1.5 && (T ? dx : dz) < .55 && e.py - g.py < 1.7 && e.py > g.py - .5) { Stats.hit('goal'); Sound.sfx('win'); home(); this.fire('goal', 0); UI.hud(); return; } }
    if (m) { m.position.set(e.px, e.py, e.pz); m.roll.rotation.x += v.z * dt * 2.4; m.roll.rotation.z -= v.x * dt * 2.4; }
  },
  think(e, dt) {
    const m = Stage.entMesh.get(e); if (!m) return; if (e.ice > this.t) { if (Math.random() < .1) Stage.burst(e.px, e.py + .6, e.pz, ['#dff6ff'], 1, 1); return; } const cry = e.t !== 'walker' && this.ents.find(q => q.t === 'crystal'), p = cry ? V3(cry.px, cry.py, cry.pz) : this.pos, hunt = cry || e.born ? 60 : e.t === 'boss' ? 14 : 7, run = e.t === 'boss' ? 1.5 : e.born ? 1.9 : 2.5;
    if (cry && Math.hypot(cry.px - e.px, cry.pz - e.pz) < .95 && Math.abs(cry.py - e.py) < 1.5) { cry.hp--; Sound.sfx('hurt'); Stage.burst(cry.px, cry.py + .9, cry.pz, ['#4ff0ff', '#fff'], 22, 5); if (e.t === 'boss') this.shove(e, (e.px - cry.px) * 2, (e.pz - cry.pz) * 2); else this.gone(e); if (cry.hp <= 0) { this.gone(cry); this.fire('crystal', 1e9); } UI.hud(); return; }
    const free = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (!inWorld(x, 0, z)) return null; const y = Math.round(e.py), s = q => { const b = Stage.get(x, q, z); return b && !isLiquid(b); }; if (isLiquid(Stage.get(x, y, z)) || isLiquid(Stage.get(x, y - 1, z))) return null; if (s(y)) return e.t !== 'walker' && !s(y + 1) && !s(y + 2) ? y + 1 : null; return s(y - 1) ? y : s(y - 2) ? y - 1 : null; };
    let vx = 0, vz = 0; const d = Math.hypot(p.x - e.px, p.z - e.pz);
    if (e.t !== 'walker' && d < hunt && Math.abs(p.y - e.py) < 6) { vx = (p.x - e.px) / (d || 1) * run; vz = (p.z - e.pz) / (d || 1) * run; } else { const a = e.dir * Math.PI / 2; vx = Math.sin(a) * 1.5; vz = Math.cos(a) * 1.5; }
    const nx = e.px + vx * dt, nz = e.pz + vz * dt, ra = .35, fx = free(nx + Math.sign(vx) * ra * (Math.abs(vx) > .2), e.pz), fz = free(e.px, nz + Math.sign(vz) * ra * (Math.abs(vz) > .2)); let stuck = false;
    if (Math.abs(vx) > .01) fx != null ? e.px = nx : stuck = true; if (Math.abs(vz) > .01) fz != null ? e.pz = nz : stuck = true; if (stuck && !(e.t !== 'walker' && d < hunt)) e.dir = (e.dir + (Math.random() < .7 ? 2 : 1)) % 4;
    const gy = free(e.px, e.pz); if (gy != null) { e.gy = gy; } if (e.gy != null) { e.py += Math.max(-6 * dt, Math.min(6 * dt, e.gy - e.py)); } m.position.set(e.px, e.py + Math.abs(Math.sin(this.t * 7 + e.x)) * .1, e.pz); if (Math.hypot(vx, vz) > .1) m.rotation.y = Math.atan2(vx, vz);
  },
  // Режим «Строй и ломай»: касание мира во время игры
  tap(px, py) {
    if (!this.g.build || this.over) return; const h = Stage.ray(px, py); if (!h || h.ent) return; const c = this.tool === 'pick' ? h.cell : h.prev; if (!inWorld(...c) || Math.hypot(c[0] + .5 - this.pos.x, c[1] + .5 - this.pos.y, c[2] + .5 - this.pos.z) > 8) return;
    if (this.tool === 'pick') { const b = Stage.get(...c); if (!b) return; this.g.blocks[cellIndex(...c)] = 0; Stage.burst(c[0] + .5, c[1] + .5, c[2] + .5, [BLOCKS[b].top, BLOCKS[b].side], 12); Sound.sfx('erase'); Stats.hit('dig'); }
    else { if (this.ents.some(e => e.x === c[0] && e.y === c[1] && e.z === c[2])) return; const i = cellIndex(...c), old = this.g.blocks[i]; this.g.blocks[i] = this.tool; if (!isLiquid(this.tool) && this.hit(this.pos.x, this.pos.y, this.pos.z)) { this.g.blocks[i] = old; return; } Sound.sfx('place'); Stats.hit('build'); }
    Stage.rebuild();
  },
};
// Счётчик действий: по нему уроки понимают, что задание выполнено
const Stats = { n: {}, reset() { this.n = {}; }, hit(k, c = 1) { this.n[k] = (this.n[k] || 0) + c; if (typeof Lessons !== 'undefined') Lessons.check(); } };
