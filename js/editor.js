// Редактор: строим мир касанием, крутим одним пальцем, приближаем двумя.
const Editor = {
  g: null, on: false, tab: 'blocks', tool: { k: 'b', v: 1 }, erase: false, brush: 1, past: [], next: [], lesson: false,
  open(g, lesson) { this.g = g; this.lesson = !!lesson; this.on = true; this.past = []; this.next = []; this.erase = false; this.brush = 1; this.tab = 'blocks'; this.tool = { k: 'b', v: 1 }; this.tested = false; Stage.load(g); Stage.spinning = false; Stage.border.visible = true; Stage.standHero(); Stage.frame(); Sound.play('none'); },
  back() { this.on = true; Stage.load(this.g); Stage.border.visible = true; Stage.spinning = false; Stage.frame(); Stage.standHero(); Sound.play('none'); },
  snap() { return { b: this.g.blocks.slice(), e: JSON.stringify(this.g.ents) }; },
  mark() { this.past.push(this.snap()); if (this.past.length > 60) this.past.shift(); this.next = []; },
  restore(s) { this.g.blocks = s.b; this.g.ents = JSON.parse(s.e); Stage.game = this.g; Stage.rebuild(); Stage.syncEnts(true); Stage.standHero(); this.changed(); },
  undo() { if (this.past.length) { this.next.push(this.snap()); this.restore(this.past.pop()); Sound.sfx('erase'); } },
  redo() { if (this.next.length) { this.past.push(this.snap()); this.restore(this.next.pop()); Sound.sfx('place'); } },
  changed(what) { this.tested = false; if (!this.lesson) { clearTimeout(this.tm); this.tm = setTimeout(() => this.flush(), 700); } if (what) { Stats.hit('change'); Stats.hit('set:' + what); } UI.undoState(); },
  flush() { clearTimeout(this.tm); if (this.g && !this.lesson) Store.save(this.g); },
  pick(k, v) { this.tool = { k, v }; this.erase = false; Stats.hit('pick'); Stats.hit('pick:' + v); },
  // h — куда попал палец
  apply(h) {
    if (!h) return; const g = this.g, T = this.tool;
    if (h.ent && !this.erase && THINGS[h.ent.t].friend && !(T.k === 'e' && T.v !== h.ent.t)) return UI.sheet('say', h.ent);
    if (this.erase) {
      if (h.ent) { if (h.ent.t === 'start') return UI.toast('Старт нельзя стереть. Его можно переставить.'); this.mark(); g.ents = g.ents.filter(e => e !== h.ent); Stage.syncEnts(); this.puff(h.ent.x, h.ent.y, h.ent.z, ['#fff', '#ffd23e']); }
      else { if (h.cell[1] < 0) return; this.mark(); let n = 0; for (const [x, y, z] of this.area(h.cell, h.n)) { const b = Stage.get(x, y, z); if (b) { g.blocks[cellIndex(x, y, z)] = 0; n++; this.puff(x, y, z, [BLOCKS[b].top, BLOCKS[b].side], 6); } } if (!n) { this.past.pop(); return; } Stage.rebuild(); }
      Sound.sfx('erase'); Stats.hit('erase'); Stats.hit('change'); return this.changed();
    }
    const [px, py, pz] = h.prev; if (!inWorld(px, py, pz)) return UI.toast(py >= H ? 'Выше строить нельзя' : 'Это край мира');
    if (T.k === 'b') {
      this.mark(); let n = 0; for (const [x, y, z] of this.area(h.prev, h.n)) if (inWorld(x, y, z) && !Stage.get(x, y, z) && !g.ents.some(e => e.x === x && e.z === z && (e.y === y || e.t === 'start' && e.y + 1 === y))) { g.blocks[cellIndex(x, y, z)] = T.v; n++; this.puff(x, y + .3, z, [BLOCKS[T.v].top], 4); }
      if (!n) { this.past.pop(); return UI.toast('Здесь занято'); } Stage.rebuild(); Stats.hit('place', n); Stats.hit('place:' + T.v, n);
    } else if (T.k === 's') {
      this.mark(); for (const [dx, dy, dz, b] of STAMPS[T.v].cells) { const x = px + dx, y = py + dy, z = pz + dz; if (inWorld(x, y, z) && !g.ents.some(e => e.t === 'start' && e.x === x && e.z === z && (e.y === y || e.y + 1 === y))) { g.blocks[cellIndex(x, y, z)] = b; if (b) g.ents = g.ents.filter(e => e.x !== x || e.y !== y || e.z !== z); } }
      Stage.rebuild(); Stage.syncEnts(); this.puff(px, py + 1, pz, ['#fff', '#ffd23e'], 24); Stats.hit('stamp');
    } else {
      const old = g.ents.find(e => e.x === px && e.y === py && e.z === pz); if (old && old.t === 'start' && T.v !== 'start') return UI.toast('Здесь стоит старт'); if (g.ents.length >= 300) return UI.toast('Предметов уже очень много');
      this.mark(); g.ents = g.ents.filter(e => e !== old && !(THINGS[T.v].one && e.t === T.v)); const e = { t: T.v, x: px, y: py, z: pz }; if (THINGS[T.v].friend) e.say = PHRASES[0]; g.ents.push(e); Stage.syncEnts(); this.puff(px, py + .4, pz, ['#fff', '#ffd23e'], 10); Stats.hit('put'); Stats.hit('put:' + T.v); if (T.v === 'start') Stage.standHero();
    }
    Sound.sfx('place'); Stats.hit('change'); this.changed();
  },
  area(c, n) { if (this.brush === 1) return [c]; const o = [], s = n[1] ? [[1, 0, 0], [0, 0, 1]] : n[0] ? [[0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = c.map((v, k) => v + s[0][k] * a + s[1][k] * b); if (inWorld(...q)) o.push(q); } return o; },
  puff(x, y, z, cols, n = 10) { Stage.burst(x + .5, y + .5, z + .5, cols, n); },
  // Болтик смотрит на игру и подсказывает, чего не хватает
  advice() {
    const g = this.g, has = t => g.ents.some(e => e.t === t), rule = (a, b) => g.rules.some(r => (!a || r[0] === a) && (!b || r[1] === b)), out = [], add = (text, go) => out.push({ text, go });
    if (!has('start')) add('Поставь старт. Иначе герой не знает, где появиться.', 'start');
    if (!g.build && !rule(null, 'win')) add('В игре пока нельзя победить. Добавь правило, где есть победа.', 'rules');
    if (rule('flag') && !has('flag') && !g.build) add('Есть правило про финиш, а самого финиша нет. Поставь его!', 'flag');
    if (rule('allCoins') && !has('coin')) add('Есть правило про монеты, но монет в мире нет. Добавь несколько.', 'coin');
    if (has('flag') && !rule('flag')) add('Финиш стоит, но ничего не делает. Нужно правило для финиша.', 'rules');
    const foe = ['target', 'bot', 'boss', 'nest'].some(has), arm = g.hero.shot !== 'none';
    if (foe && !arm) add('В игре есть цели, но герою нечем стрелять. Дай ему краскомёт!', 'hero');
    if (arm && !foe && !has('walker') && !has('chaser')) add('У героя есть метатель, а целей нет. Поставь мишени!', 'target');
    if (rule('allHits') && !foe && !has('walker') && !has('chaser') && !arm) add('Правило ждёт, что герой собьёт все цели. Поставь хотя бы одну.', 'target');
    if ((has('bot') || has('boss')) && !rule('monster')) add('Монстры кидаются шариками, но ничего не случается. Добавь для них правило.', 'rules');
    if (rule('allGates') && !has('gate')) add('Для гонки нужны ворота. Расставь их вдоль дороги.', 'gate');
    if (has('gate') && !rule('allGates')) add('Ворота стоят, но за них ничего не дают. Добавь правило.', 'rules');
    if (has('rival') && !has('gate')) add('Соперник не знает, куда ехать. Поставь ворота.', 'gate');
    if (has('ball') !== has('goal')) add(has('ball') ? 'Мяч есть, а ворот нет. Поставь футбольные ворота.' : 'Ворота есть, а мяча нет. Добавь мяч!', has('ball') ? 'goal' : 'ball');
    if (has('goal') && !rule('goal')) add('За гол пока ничего не дают. Добавь правило.', 'rules');
    if (rule('points') && !rule(null, 'point')) add('Очки нужны для победы, но их негде взять. Добавь правило с очком.', 'rules');
    if (rule('crystal') && !has('crystal')) add('Есть правило про кристалл, а кристалла нет. Поставь его.', 'crystal');
    if (has('crystal') && !rule('crystal')) add('Кристалл никому не важен. Добавь правило, что будет, если его потерять.', 'rules');
    if (has('door') && !has('key') && !rule(null, 'openDoors')) add('Дверь заперта, а ключа нет. Спрячь где-нибудь ключ.', 'key');
    if (g.ents.filter(e => e.t === 'portal').length === 1) add('Телепорт всего один. Поставь второй, чтобы было куда попасть.', 'portal');
    if (rule('timeUp') && !g.time) add('Есть правило про время, но часы выключены. Включи время.', 'rules');
    if ((has('walker') || has('chaser')) && !rule('monster')) add('Монстры есть, но они ничего не делают. Добавь для них правило.', 'rules');
    if (out.length < 2 && !this.tested) add('Нажми «Играть» и проверь, получается ли пройти игру.', 'play');
    if (!out.length && !has('coin')) add('Добавь монеты, чтобы было интереснее искать дорогу.', 'coin');
    if (!out.length && !g.ents.some(e => THINGS[e.t].friend)) add('Посели друга и научи его говорить. Он даст игроку подсказку.', 'chick');
    if (!out.length) add('Отличная игра! Покажи её маме, папе или друзьям и спроси, что им понравилось.', '');
    return out.slice(0, 3);
  },
};

// ---- Пальцы и мышь ----
const Touch = {
  p: new Map(), moved: false,
  init(cv) {
    cv.addEventListener('pointerdown', e => { Sound.unlock(); try { cv.setPointerCapture(e.pointerId); } catch {} if (!this.p.size) this.moved = false; else this.moved = true; this.p.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button }); });
    cv.addEventListener('pointermove', e => {
      const q = this.p.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse' && Editor.on) this.hover(e.clientX, e.clientY); return; }
      const dx = e.clientX - q.x, dy = e.clientY - q.y, c = Stage.cam; if (Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 11) this.moved = true; const others = [...this.p.entries()].filter(([id]) => id !== e.pointerId);
      if (Play.active) { if (this.moved) { Play.dragging = true; c.yaw -= dx * .006; c.pitch = Play.view === 'eyes' ? Math.max(-.9, Math.min(.9, c.pitch + dy * .004)) : Math.max(.12, Math.min(1.25, c.pitch + dy * .005)); } }
      else if (Editor.on && this.moved) {
        if (others.length) { const o = others[0][1], d0 = Math.hypot(q.x - o.x, q.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 5) c.dist = Math.max(7, Math.min(60, c.dist * d0 / d1)); this.pan(dx / 2, dy / 2); }
        else if (q.b === 2) this.pan(dx, dy); else { c.yaw -= dx * .006; c.pitch = Math.max(.1, Math.min(1.5, c.pitch + dy * .005)); }
      } q.x = e.clientX; q.y = e.clientY;
    });
    const up = e => { const q = this.p.get(e.pointerId); if (!q) return; this.p.delete(e.pointerId); if (!this.p.size) Play.dragging = false; if (e.type !== 'pointerup' || this.moved || q.b === 2) return; if (Play.active) Play.tap(q.x, q.y); else if (Editor.on && UI.screen === 'editor') Editor.apply(Stage.ray(q.x, q.y)); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => { Stage.ghost.visible = false; });
    cv.addEventListener('wheel', e => { e.preventDefault(); if (Editor.on) Stage.cam.dist = Math.max(7, Math.min(60, Stage.cam.dist * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: false });
    const K = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyF: 'fire', Enter: 'fire' };
    addEventListener('keydown', e => { if (K[e.code] && Play.active && !/INPUT|TEXTAREA/.test(e.target.tagName)) { Play.keys[K[e.code]] = true; if (!Play.over) e.preventDefault(); } if (Editor.on && (e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? Editor.redo() : Editor.undo(); } });
    addEventListener('keyup', e => { if (K[e.code]) Play.keys[K[e.code]] = false; }); addEventListener('blur', () => { Play.keys = {}; });
  },
  pan(dx, dy) { const c = Stage.cam, k = c.dist * .0016; c.x = Math.max(0, Math.min(W, c.x - (Math.cos(c.yaw) * dx + Math.sin(c.yaw) * dy) * k)); c.z = Math.max(0, Math.min(D, c.z + (Math.sin(c.yaw) * dx - Math.cos(c.yaw) * dy) * k)); },
  hover(x, y) { const h = Stage.ray(x, y), g = Stage.ghost, c = h && (Editor.erase ? h.cell : h.prev); g.visible = !!h && inWorld(...c) && UI.screen === 'editor'; if (g.visible) { g.position.set(c[0] + .5, c[1] + .5, c[2] + .5); g.material.color.set(Editor.erase ? '#ff4040' : '#fff'); } },
};
