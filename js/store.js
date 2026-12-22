// Сохранение. Сразу в планшет, а если страница открыта с входом в Claude — ещё и в личное хранилище владельца.
const Store = {
  games: [], done: [], opts: { voice: true, sound: true }, db: null, uid: null, cloud: 'off', gone: {},
  read(k, d) { try { return JSON.parse(localStorage.getItem('mk.' + k)) ?? d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem('mk.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  load() { this.gone = this.read('gone', {}); this.games = this.read('games', []).map(p => { try { return unpackGame(p); } catch { return null; } }).filter(Boolean); this.done = this.read('done', []).filter(Number.isInteger); this.opts = { ...this.opts, ...this.read('opts', {}) }; Sound.voice = this.opts.voice; Sound.on = this.opts.sound; },
  flush() { return this.write('games', this.games.map(packGame)); },
  save(g) { g.at = Date.now(); const i = this.games.findIndex(q => q.id === g.id); if (i < 0) this.games.unshift(g); else this.games[i] = g; this.ok = this.flush(); this.later(g.id); },
  remove(id) { this.games = this.games.filter(g => g.id !== id); this.gone[id] = Date.now(); this.write('gone', this.gone); this.flush(); this.later(id); },
  finish(i) { if (!this.done.includes(i)) this.done.push(i); this.write('done', this.done); this.later('progress'); },
  setOpt(k, v) { this.opts[k] = v; this.write('opts', this.opts); Sound.voice = this.opts.voice; Sound.on = this.opts.sound; if (!v) Sound.hush(); },
  later(id) { if (!this.db) return; (this.dirty = this.dirty || new Set()).add(id); clearTimeout(this.tm); this.tm = setTimeout(() => this.push(), 2500); },
  path(id) { return 'data/users/' + this.uid + '/' + id; },
  async push() {
    if (this.busy || !this.dirty) return; this.busy = true; const ids = [...this.dirty]; this.dirty.clear();
    for (const id of ids) try { const g = this.games.find(q => q.id === id); await this.db.doc(this.path(id)).set(id === 'progress' ? { done: this.done } : g ? { game: JSON.stringify(packGame(g)), at: g.at } : { gone: this.gone[id] || Date.now() }); this.cloud = 'on'; } catch { this.cloud = 'err'; }
    this.busy = false; if (this.dirty.size) this.later('progress');
  },
  async connect() {
    if (!window.claude || !claude.use) return;
    claude.use('tts').then(t => { Sound.tts = t; }).catch(() => {});
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const uid = await user.id(); if (!uid) return; this.uid = uid;
      const snap = await db.collection('data/users/' + uid).get(); this.db = db; this.cloud = 'on'; const seen = {};
      snap.docs.forEach(d => { const v = d.data(); if (d.id === 'progress') { (v.done || []).forEach(i => Number.isInteger(i) && !this.done.includes(i) && this.done.push(i)); return; }
        if (v.gone) { seen[d.id] = v.gone; const g = this.games.find(q => q.id === d.id); if (g && g.at < v.gone) this.games = this.games.filter(q => q !== g); return; }
        seen[d.id] = v.at; try { const g = unpackGame(JSON.parse(v.game)); g.id = d.id; g.at = v.at; const i = this.games.findIndex(q => q.id === g.id); if ((this.gone[g.id] || 0) > g.at) return this.later(g.id); if (i < 0) this.games.push(g); else if (this.games[i].at < g.at && !(Editor.g && Editor.g.id === g.id)) this.games[i] = g; } catch {} });
      this.games.sort((a, b) => b.at - a.at); this.games.forEach(g => { if (!(seen[g.id] >= g.at)) this.later(g.id); }); if (this.done.length) this.later('progress'); this.flush(); this.write('done', this.done); if (['games', 'lessons', 'home'].includes(UI.screen)) UI.go(UI.screen);
    } catch { this.cloud = 'err'; }
  },
};
