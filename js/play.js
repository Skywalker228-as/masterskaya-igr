// Игра: движение героя, столкновения, монстры и выполнение правил, которые собрал ребёнок.
const GRAV = 26, BODY = .3, TALL = 1.35;
const Play = {
  active: false, input: { x: 0, y: 0, jump: false }, keys: {},
  start(game, opts = {}) {
    this.src = game; const g = this.g = unpackGame(JSON.parse(JSON.stringify(packGame(game)))); this.opts = opts; g.ents.forEach(e => { e.live = true; e.px = e.x + .5; e.py = e.y; e.pz = e.z + .5; e.dir = 0; });
    this.home = g.ents.find(e => e.t === 'start') || { x: 12, y: Stage.topHit.call({ ...Stage, game: g, get: Stage.get }, 12, 12).prev[1], z: 12 };
    Object.assign(this, { active: true, over: false, won: false, t: 0, hearts: g.hearts, coins: 0, total: g.ents.filter(e => e.t === 'coin').length, left: g.time || 0, keysHeld: 0, inv: 0, cool: {}, fx: {}, ents: g.ents.slice(), auto: null, tool: 'pick', near: new Set(), safe: 0 });
    this.input = { x: 0, y: 0, jump: false }; Stage.load(g); Stage.spinning = false; Stage.border.visible = false; Stage.showHero(g.hero); this.pos = V3(0, 0, 0); this.vel = V3(0, 0, 0); this.face = Math.PI; this.toHome();
    Object.assign(Stage.cam, { yaw: 0, pitch: .5, dist: 9 }); this.follow(1); Sound.play(g.music); Stats.hit('play'); UI.hud(true); this.fire('start');
  },
  stop() { this.active = false; UI.bubble(null); },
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
    if (b === 'heal') { this.hearts = Math.min(5, this.hearts + 1); Sound.sfx('heal'); }
    if (b === 'home') { this.toHome(); Sound.sfx('portal'); }
    if (b === 'fireworks') Stage.fireworks(p);
    if (b === 'superjump') { this.fx.jump = this.t + 8; Sound.sfx('spring'); } if (b === 'fast') { this.fx.fast = this.t + 8; Sound.sfx('spring'); }
    if (b === 'giant') this.fx.giant = this.t + 8;
    if (b === 'openDoors') this.ents.forEach(e => e.t === 'door' && this.open(e));
    if (b === 'noMonsters') this.ents.filter(e => e.t === 'walker' || e.t === 'chaser').forEach(e => { Stage.burst(e.px, e.py + .5, e.pz, ['#c9a6ff', '#fff'], 16); this.gone(e); });
    if (b === 'night') { this.g.mood = 'night'; Stage.setMood('night'); }
    UI.hud();
  },
  open(d) { if (!d.open) { d.open = true; Sound.sfx('door'); } },
  gone(e) { this.ents = this.ents.filter(q => q !== e); this.g.ents = this.ents; Stage.syncEnts(); },
  end(win, why) {
    if (this.over) return; this.over = true; this.won = win; Sound.play('none'); Sound.sfx(win ? 'win' : 'lose'); this.input = { x: 0, y: 0, jump: false }; UI.bubble(null);
    if (win) { Stats.hit('win'); Stage.fireworks(this.pos); } setTimeout(() => this.active && this.over && UI.endCard(win, why), win ? 1300 : 700);
  },
  follow(k) {
    const c = Stage.cam, p = this.pos; c.x += (p.x - c.x) * k; c.y += (p.y + 1.1 - c.y) * k; c.z += (p.z - c.z) * k; let d = 9;
    const dir = V3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), h = Stage.cast(V3(p.x, p.y + 1.1, p.z), dir, 9, true); if (h) d = Math.max(2.2, h.t - .3); c.dist += (d - c.dist) * (d < c.dist ? Math.min(1, k * 2.5) : k * .4);
  },
  update(dt) {
    if (!this.active) return; const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) this.step(dt / n);
    this.follow(1 - Math.exp(-dt * 9)); const h = Stage.hero, sp = Math.hypot(this.vel.x, this.vel.z); h.position.copy(this.pos); let df = this.face - h.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); h.rotation.y += df * Math.min(1, dt * 14);
    const big = this.fx.giant > this.t ? 1.7 : 1; h.scale.lerp(V3(big, big, big), Math.min(1, dt * 6)); h.visible = !(this.inv > this.t && Math.floor(this.t * 12) % 2) && Stage.cam.dist > 1.5;
    if (this.over && this.won) { h.rotation.y += dt * 5; h.position.y += Math.abs(Math.sin(this.t * 7)) * .5; animHero(h, this.t, 0, true); } else animHero(h, this.t, sp, !this.ground);
    if (this.g.time && !this.over) { const a = Math.ceil(this.left); this.left = Math.max(0, this.left - dt); if (Math.ceil(this.left) !== a) UI.hud(); if (!this.left) this.fire('timeUp', 1e9); }
    UI.trackBubble();
  },
  step(dt) {
    this.t += dt; const p = this.pos, v = this.vel, K = this.keys, inp = this.input; let ix = inp.x + (K.right ? 1 : 0) - (K.left ? 1 : 0), iy = inp.y + (K.down ? 1 : 0) - (K.up ? 1 : 0), jump = inp.jump || K.jump;
    if (this.auto) { const s = this.auto[0]; if (!s) this.auto = null; else { ix = s[1]; iy = s[2]; jump = !!s[3]; if ((s[0] -= dt) <= 0) this.auto.shift(); } }
    const L = Math.hypot(ix, iy); if (L > 1) { ix /= L; iy /= L; } if (this.over) ix = iy = jump = 0;
    const yaw = Stage.cam.yaw, dx = Math.cos(yaw) * ix + Math.sin(yaw) * iy, dz = -Math.sin(yaw) * ix + Math.cos(yaw) * iy;
    const cx = Math.floor(p.x), cz = Math.floor(p.z), feet = Stage.get(cx, Math.floor(p.y + .15), cz), body = Stage.get(cx, Math.floor(p.y + .5), cz), under = Stage.get(cx, Math.floor(p.y - .1), cz), wet = feet === 12 || body === 12;
    const spd = SPEEDS[this.g.hero.speed].v * (this.fx.fast > this.t ? 1.6 : 1) * (wet ? .6 : 1), grip = this.ground ? (under === 10 ? 2 : 14) : 6, q = Math.min(1, grip * dt); v.x += (dx * spd - v.x) * q; v.z += (dz * spd - v.z) * q;
    if (Math.hypot(dx, dz) > .1) { this.face = Math.atan2(dx, dz); if (!this.dragging && iy < .55) { let a = Math.atan2(-dx, -dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); Stage.cam.yaw += a * dt * .75; } }
    if (this.ground) this.last = this.t;
    if (jump && !this.held && (this.t - (this.last ?? -9) < .12 || wet) && v.y < 3) { v.y = Math.sqrt(2 * GRAV * JUMPS[this.fx.jump > this.t ? 2 : this.g.hero.jump].v) * (wet ? .75 : 1); this.last = -9; Sound.sfx('jump'); Stats.hit('jump'); this.held = true; } if (!jump) this.held = false;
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
      if (this.over) return; if (e.t === 'walker' || e.t === 'chaser') this.think(e, dt);
      const ax = Math.abs(e.px - p.x), az = Math.abs(e.pz - p.z), dy = p.y - e.py, reach = e.t === 'flag' ? 1.12 : .68, on = ax < reach && az < reach && dy > -1.3 && dy < .95, m = Stage.entMesh.get(e);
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
      else if (e.t === 'walker' || e.t === 'chaser') { if (vy < -2 && dy > .3) { this.vel.y = 9; this.gone(e); Sound.sfx('stomp'); Stats.hit('stomp'); Stage.burst(e.px, e.py + .4, e.pz, ['#c9a6ff', '#fff'], 18, 4); this.fire('stomp', 0); } else if (ax < .6 && az < .6 && this.inv < this.t) { this.fire('monster'); this.vel.x = Math.sign(p.x - e.px) * 6; this.vel.z = Math.sign(p.z - e.pz) * 6; } }
    }
  },
  think(e, dt) {
    const m = Stage.entMesh.get(e); if (!m) return; const p = this.pos, free = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (!inWorld(x, 0, z)) return null; const y = Math.round(e.py), s = q => { const b = Stage.get(x, q, z); return b && !isLiquid(b); }; if (isLiquid(Stage.get(x, y, z)) || isLiquid(Stage.get(x, y - 1, z))) return null; if (s(y)) return e.t === 'chaser' && !s(y + 1) && !s(y + 2) ? y + 1 : null; return s(y - 1) ? y : s(y - 2) ? y - 1 : null; };
    let vx = 0, vz = 0; const d = Math.hypot(p.x - e.px, p.z - e.pz);
    if (e.t === 'chaser' && d < 7 && Math.abs(p.y - e.py) < 4) { vx = (p.x - e.px) / (d || 1) * 2.5; vz = (p.z - e.pz) / (d || 1) * 2.5; } else { const a = e.dir * Math.PI / 2; vx = Math.sin(a) * 1.5; vz = Math.cos(a) * 1.5; }
    const nx = e.px + vx * dt, nz = e.pz + vz * dt, ra = .35, fx = free(nx + Math.sign(vx) * ra * (Math.abs(vx) > .2), e.pz), fz = free(e.px, nz + Math.sign(vz) * ra * (Math.abs(vz) > .2)); let stuck = false;
    if (Math.abs(vx) > .01) fx != null ? e.px = nx : stuck = true; if (Math.abs(vz) > .01) fz != null ? e.pz = nz : stuck = true; if (stuck && !(e.t === 'chaser' && d < 7)) e.dir = (e.dir + (Math.random() < .7 ? 2 : 1)) % 4;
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
