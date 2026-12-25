// Звуки и музыка создаются прямо в браузере. Голос: сначала голос Claude (если доступен), иначе голос планшета.
const Sound = {
  ctx: null, on: true, voice: true, tts: null, tune: 'none', step: 0, next: 0, last: '',
  unlock() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      this.master = this.ctx.createGain(); this.master.gain.value = .5; this.master.connect(this.ctx.destination);
      this.mus = this.ctx.createGain(); this.mus.gain.value = .35; this.mus.connect(this.master); }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  note(f, t, len, type = 'triangle', vol = .3, to, out) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); g.connect(out || this.master); o.start(t); o.stop(t + len + .02);
  },
  sfx(n) {
    if (!this.on || !this.ctx) return; const t = this.ctx.currentTime, N = (...a) => this.note(...a);
    ({ shoot: () => N(720, t, .1, 'triangle', .2, 260), splat: () => N(240, t, .09, 'square', .09, 110), kick: () => N(170, t, .12, 'triangle', .35, 70), gate: () => { N(660, t, .1, 'triangle', .25); N(990, t + .09, .2, 'triangle', .25); }, place: () => N(260, t, .09, 'square', .12, 420), erase: () => N(380, t, .12, 'triangle', .25, 140), tap: () => N(620, t, .05, 'triangle', .15),
      coin: () => { N(988, t, .09, 'square', .12); N(1319, t + .08, .22, 'square', .12); }, jump: () => N(300, t, .18, 'triangle', .3, 640), spring: () => N(220, t, .35, 'sawtooth', .12, 1100),
      hurt: () => N(330, t, .3, 'sawtooth', .16, 90), stomp: () => N(500, t, .16, 'square', .14, 120), key: () => [784, 988, 1175].forEach((f, i) => N(f, t + i * .07, .16, 'triangle', .25)),
      heal: () => [523, 659, 784].forEach((f, i) => N(f, t + i * .08, .2, 'sine', .3)), door: () => N(140, t, .3, 'square', .14, 220), portal: () => N(900, t, .4, 'sine', .25, 200),
      win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => N(f, t + i * .13, .3, 'square', .13)), lose: () => [392, 349, 311, 262].forEach((f, i) => N(f, t + i * .2, .3, 'triangle', .3)),
      done: () => [659, 880].forEach((f, i) => N(f, t + i * .1, .25, 'triangle', .3)), fire: () => { for (let i = 0; i < 5; i++) N(300 + i * 90, t + i * .16, .25, 'sawtooth', .07, 1500); },
    }[n] || (() => {}))();
  },
  play(tune) { if (tune !== this.tune) { this.tune = tune; this.step = 0; if (this.ctx) this.next = this.ctx.currentTime + .1; } },
  tick() {
    const c = this.ctx; if (!c || !this.on || this.tune === 'none' || c.state !== 'running') return;
    const T = {
      happy: { bpm: 132, ch: [0, 5, 7, 0], mel: [4, 7, 9, 7, 4, 2, 0, -1, 4, 7, 12, 9, 7, 4, 2, -1], base: 262, w: 'triangle' },
      calm: { bpm: 84, ch: [0, 9, 5, 7], mel: [7, -1, 4, -1, 9, -1, 7, -1, 12, -1, 9, 7, 4, -1, 2, -1], base: 262, w: 'sine' },
      brave: { bpm: 144, ch: [0, 8, 3, 10], mel: [0, 0, 7, 0, 3, 5, 7, -1, 12, 10, 7, 5, 7, 3, 2, 0], base: 220, w: 'square' },
      secret: { bpm: 100, ch: [0, 1, 0, 8], mel: [0, -1, 3, -1, 7, 6, -1, 3, 0, -1, 8, 7, -1, 6, 3, -1], base: 220, w: 'triangle' },
    }[this.tune]; const st = 60 / T.bpm / 2;
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .25) {
      const s = this.step, bar = Math.floor(s / 8) % 4, root = T.base * Math.pow(2, (T.ch[bar] > 6 ? T.ch[bar] - 12 : T.ch[bar]) / 12), m = T.mel[s % 16];
      if (m >= 0) this.note(T.base * 2 * Math.pow(2, m / 12), this.next, st * 1.6, T.w, T.w === 'square' ? .1 : .24, 0, this.mus);
      if (s % 4 === 0) this.note(root / 2, this.next, st * 3, 'triangle', .4, 0, this.mus);
      if (s % 4 === 2) for (const k of [0, 7]) this.note(root * Math.pow(2, k / 12), this.next, st, 'sine', .14, 0, this.mus);
      this.next += st; this.step++;
    }
  },
  ruVoice() { try { return speechSynthesis.getVoices().find(v => /^ru/i.test(v.lang)); } catch { return null; } },
  hush() { try { this.tts && this.tts.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} this.duck(false); },
  duck(d) { if (this.mus) this.mus.gain.setTargetAtTime(d ? .1 : .35, this.ctx.currentTime, .1); },
  // Обещание выполняется, когда фраза сказана (или когда её успели бы прочитать).
  // own: фразу написал ребёнок, поэтому её читает только голос планшета и она никуда не отправляется.
  async say(text, own) {
    this.hush(); this.last = text; const id = this.sayId = (this.sayId || 0) + 1;
    const read = 900 + text.length * 62, pause = ms => new Promise(r => setTimeout(r, ms));
    if (!this.voice) return pause(read);
    this.duck(true);
    let spoken = false;
    if (this.tts && !own) { try { await Promise.race([this.tts.speak(text, { language: 'ru', rate: .95 }).then(() => { spoken = true; }), pause(read * 2 + 5000)]); } catch {} }
    if (!spoken && id === this.sayId && window.speechSynthesis && this.ruVoice()) spoken = await new Promise(res => {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; u.rate = .95; u.pitch = 1.15; u.voice = this.ruVoice(); u.onend = () => res(true); u.onerror = () => res(false);
      this.utter = u; speechSynthesis.speak(u); setTimeout(() => res(true), read * 2 + 4000);
    });
    if (!spoken && id === this.sayId) await pause(read);
    if (id === this.sayId) this.duck(false);
  },
};
if (window.speechSynthesis) speechSynthesis.getVoices();
